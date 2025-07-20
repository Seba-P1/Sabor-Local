
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { doc, getDoc, runTransaction, collection, addDoc, query, where, documentId, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller, OrderItemForApi, OrderItem, Product, Order } from '@/types';
import { z } from 'zod';

const OrderItemApiSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
  name: z.string(), // name can be trusted as it's for display in MP
  price: z.number().positive(),
  flavors: z.array(z.object({ name: z.string(), quantity: z.number() })).optional(),
  units_per_product: z.number().int().positive(),
});

const RequestBodySchema = z.object({
  items: z.array(OrderItemApiSchema).min(1),
  sellerId: z.string(),
  buyer: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    phone: z.string().optional(),
  }),
  shippingOption: z.enum(['delivery', 'pickup']),
  deliveryAddress: z.string().optional(),
});


async function createPreferenceAndUpdateOrder(
    validatedData: z.infer<typeof RequestBodySchema>
): Promise<{ preferenceId: string; init_point: string; orderId: string }> {

    const sellerDocRef = doc(db, "sellers", validatedData.sellerId);
    const sellerDoc = await getDoc(sellerDocRef);

    if (!sellerDoc.exists()) {
        throw new Error('Vendedor no encontrado.');
    }
    const sellerData = sellerDoc.data() as Seller;
    const shippingCost = sellerData.shippingPrice || 0;
    const accessToken = sellerData.mp_access_token;

    if (!accessToken) {
        throw new Error('El vendedor no tiene una cuenta de Mercado Pago conectada.');
    }
    
    let finalItemsForMP: any[] = [];
    let calculatedSubtotal = 0;
    let newOrderId = `order_${new Date().getTime()}`;

    // --- Firestore Transaction ---
    await runTransaction(db, async (transaction) => {
        const productIds = validatedData.items.map(item => item.id);
        const productsRef = collection(db, `sellers/${validatedData.sellerId}/products`);
        const q = query(productsRef, where(documentId(), "in", productIds));
        const productDocs = await getDocs(q); // getDocs is allowed in transactions

        const productsMap = new Map(productDocs.docs.map(doc => [doc.id, doc.data() as Product]));

        for (const item of validatedData.items) {
            const productRef = doc(db, `sellers/${validatedData.sellerId}/products`, item.id);
            const productSnap = await transaction.get(productRef);

            if (!productSnap.exists()) {
                throw new Error(`Producto "${item.name}" no encontrado.`);
            }

            const productData = productSnap.data() as Product;

            if (!productData.isActive) {
                throw new Error(`Producto "${item.name}" ya no está disponible.`);
            }

            if (productData.stock < item.quantity) {
                throw new Error(`Stock insuficiente para "${item.name}". Solo quedan ${productData.stock}.`);
            }
            
            // Decrease stock
            const newStock = productData.stock - item.quantity;
            transaction.update(productRef, { stock: newStock });

            // Add to items for Mercado Pago preference
            finalItemsForMP.push({
                id: item.id,
                title: item.name,
                quantity: item.quantity,
                unit_price: Number(productData.basePrice),
                currency_id: 'ARS',
            });
            calculatedSubtotal += productData.basePrice * item.quantity;
        }

        // Add shipping as an item if applicable
        if (validatedData.shippingOption === 'delivery' && shippingCost > 0) {
            finalItemsForMP.push({
                id: 'shipping',
                title: 'Costo de envío',
                quantity: 1,
                unit_price: shippingCost,
                currency_id: 'ARS',
            });
        }
        
        // Create the order document within the transaction
        const orderItems: OrderItem[] = validatedData.items.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            flavors: item.flavors,
            units_per_product: item.units_per_product,
        }));
        
        const newOrder: Omit<Order, 'id'> = {
            buyer: validatedData.buyer,
            sellerId: validatedData.sellerId,
            items: orderItems,
            totalPrice: calculatedSubtotal + (validatedData.shippingOption === 'delivery' ? shippingCost : 0),
            shippingOption: validatedData.shippingOption,
            deliveryAddress: validatedData.deliveryAddress || null,
            createdAt: new Date().toISOString(),
            status: 'pendiente',
            paymentStatus: 'pending',
        };
        
        const orderRef = doc(collection(db, "orders"));
        newOrderId = orderRef.id; // Get the auto-generated ID
        transaction.set(orderRef, { ...newOrder, id: newOrderId });
    });
    // --- End of Transaction ---

    const client = new MercadoPagoConfig({ accessToken });
    const preference = new Preference(client);

    const preferenceBody = {
        items: finalItemsForMP,
        purpose: 'wallet_purchase' as 'wallet_purchase',
        back_urls: {
            success: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=success&order_id=${newOrderId}`,
            failure: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=failure&order_id=${newOrderId}`,
            pending: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=pending&order_id=${newOrderId}`,
        },
        auto_return: 'approved' as 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/webhook?seller_id=${validatedData.sellerId}`,
        external_reference: newOrderId,
    };
    
    const result = await preference.create({ body: preferenceBody });

    return { preferenceId: result.id!, init_point: result.init_point!, orderId: newOrderId };
}


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const validation = RequestBodySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ message: 'Petición inválida.', errors: validation.error.errors }, { status: 400 });
    }

    const { preferenceId, init_point, orderId } = await createPreferenceAndUpdateOrder(validation.data);

    return NextResponse.json({ id: preferenceId, init_point: init_point, orderId: orderId });

  } catch (error: any) {
    console.error('Error al crear preferencia de Mercado Pago:', error.message);
    // Use 409 Conflict for business logic errors (like out of stock)
    if (error.message.includes('Stock insuficiente') || error.message.includes('no está disponible')) {
        return NextResponse.json({ message: error.message }, { status: 409 });
    }
     if (error.message.includes('Mercado Pago conectada')) {
        return NextResponse.json({ message: error.message }, { status: 412 });
    }
    return NextResponse.json({ message: 'Error interno del servidor', error: error.message }, { status: 500 });
  }
}
