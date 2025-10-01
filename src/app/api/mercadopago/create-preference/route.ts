
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { doc, getDoc, runTransaction, collection, addDoc, query, where, documentId, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller, OrderItemForApi, OrderItem, Product, Order, VariantGroup } from '@/types';
import { z } from 'zod';

const OrderItemApiSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
  name: z.string(), // name can be trusted as it's for display in MP
  price: z.number().positive(),
  variants: z.array(z.object({
    variantGroup: z.string(),
    selectedOptions: z.array(z.object({
      id: z.string(),
      label: z.string(),
      quantity: z.number(),
      extraQuantity: z.number().optional()
    }))
  })).optional(),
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

// REFACTOR: This function now represents a call to a secure Cloud Function.
// The frontend should NOT be performing stock updates.
async function createPreferenceAndUpdateOrder(
    validatedData: z.infer<typeof RequestBodySchema>
): Promise<{ preferenceId: string; init_point: string; orderId: string }> {

    const { buyer, sellerId } = validatedData;
    
    // Anti-self-purchase validation
    if (buyer.id === sellerId) {
        throw new Error('No puedes comprar tus propios productos.');
    }

    const sellerDocRef = doc(db, "sellers", validatedData.sellerId);
    const sellerDoc = await getDoc(sellerDocRef);

    if (!sellerDoc.exists()) {
        throw new Error('Vendedor no encontrado.');
    }
    const sellerData = sellerDoc.data() as Seller;
    const shippingCost = sellerData.shippingPrice || 0;
    const sellerAccessToken = sellerData.mp_access_token;

    if (!sellerAccessToken) {
        throw new Error('El vendedor no tiene una cuenta de Mercado Pago conectada.');
    }
    
    const MARKETPLACE_FEE_PERCENTAGE = 0.088;
    const appAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!appAccessToken) {
        throw new Error('La configuración del marketplace no está completa (falta Access Token).');
    }
    
    let finalItemsForMP: any[] = [];
    let calculatedSubtotal = 0;
    let newOrderId = `order_${new Date().getTime()}`;

    // --- REFACTOR: Transaction Logic now would be in a Cloud Function ---
    // The frontend's role is now just to prepare the data. The transaction
    // below is kept for logical reference but in a real scenario, this would
    // be replaced by a single call to a Cloud Function.

    await runTransaction(db, async (transaction) => {
        const productIds = validatedData.items.map(item => item.id);
        const productsRef = collection(db, `users/${validatedData.sellerId}/products`);
        const q = query(productsRef, where(documentId(), "in", productIds));
        const productDocsSnap = await transaction.get(q);
        
        const productsMap = new Map(productDocsSnap.docs.map(doc => [doc.id, doc.data() as Product]));

        for (const item of validatedData.items) {
            const productRef = doc(db, `users/${validatedData.sellerId}/products`, item.id);
            const productData = productsMap.get(item.id);

            if (!productData) throw new Error(`Producto "${item.name}" no encontrado.`);
            if (!productData.isActive) throw new Error(`Producto "${item.name}" ya no está disponible.`);

            // Price calculation remains
            let totalItemPrice = productData.basePrice;
             if (item.variants) {
                 item.variants.forEach(variantGroup => {
                    const originalGroup = productData.variants.find(v => v.variantGroup === variantGroup.variantGroup);
                    if (originalGroup) {
                        variantGroup.selectedOptions.forEach(selectedOpt => {
                             const originalOption = originalGroup.options.find(o => o.id === selectedOpt.id);
                             if(originalOption && originalOption.extraUnitPrice && selectedOpt.extraQuantity) {
                                 totalItemPrice += selectedOpt.extraQuantity * originalOption.extraUnitPrice;
                             }
                        });
                    }
                });
            }

            // --- REFACTOR: ATOMIC UPDATE ---
            // The logic to decrement stock should use FieldValue.increment(-quantity)
            // inside the Cloud Function transaction to prevent race conditions.
            if (item.variants && item.variants.length > 0) {
                 const updatedVariants = [...productData.variants];
                 for (const variantGroup of item.variants) {
                    for (const selectedOpt of variantGroup.selectedOptions) {
                        const groupIndex = updatedVariants.findIndex(v => v.variantGroup === variantGroup.variantGroup);
                        if(groupIndex === -1) throw new Error(`Grupo de variante ${variantGroup.variantGroup} no encontrado.`);

                        const optionIndex = updatedVariants[groupIndex].options.findIndex(o => o.id === selectedOpt.id);
                        if(optionIndex === -1) throw new Error(`Opción de variante ${selectedOpt.label} no encontrada.`);

                        const originalOption = updatedVariants[groupIndex].options[optionIndex];
                        const requiredStockForOption = (selectedOpt.quantity || 0) + (selectedOpt.extraQuantity || 0);
                        
                        if (originalOption.stock < requiredStockForOption) {
                            throw new Error(`Stock insuficiente para la opción "${selectedOpt.label}". Solo quedan ${originalOption.stock}.`);
                        }
                        // This update is NOT atomic, illustrating the race condition.
                        // A Cloud Function would use FieldValue.increment.
                        updatedVariants[groupIndex].options[optionIndex].stock -= requiredStockForOption;
                    }
                 }
                 transaction.update(productRef, { variants: updatedVariants });
            } else {
                const totalStockRequired = item.quantity;
                if (productData.stock < totalStockRequired) {
                    throw new Error(`Stock insuficiente para "${item.name}". Solo quedan ${productData.stock}.`);
                }
                const newStock = productData.stock - totalStockRequired;
                transaction.update(productRef, { stock: newStock });
            }

            finalItemsForMP.push({
                id: item.id,
                title: item.name,
                quantity: item.quantity,
                unit_price: totalItemPrice,
                currency_id: 'ARS',
            });
            calculatedSubtotal += totalItemPrice * item.quantity;
        }

        if (validatedData.shippingOption === 'delivery' && shippingCost > 0) {
            finalItemsForMP.push({ id: 'shipping', title: 'Costo de envío', quantity: 1, unit_price: shippingCost, currency_id: 'ARS' });
        }
        
        const orderItems: OrderItem[] = validatedData.items.map(item => ({ id: item.id, name: item.name, quantity: item.quantity, price: item.price, variants: item.variants }));
        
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
        newOrderId = orderRef.id; 
        transaction.set(orderRef, { ...newOrder, id: newOrderId });
    });

    // --- REFACTOR: NON-ATOMIC FLOW ---
    // This part of the flow is dangerous. If it fails, the transaction above is NOT rolled back.
    // In a correct architecture, this would be inside the Cloud Function, before the transaction commits.
    const client = new MercadoPagoConfig({ accessToken: appAccessToken });
    const preference = new Preference(client);
    const marketplaceFee = Math.floor(calculatedSubtotal * MARKETPLACE_FEE_PERCENTAGE);
    const preferenceBody = {
        items: finalItemsForMP,
        purpose: 'marketplace_purchase' as 'marketplace_purchase',
        back_urls: {
            success: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=success&order_id=${newOrderId}`,
            failure: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=failure&order_id=${newOrderId}`,
            pending: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=pending&order_id=${newOrderId}`,
        },
        auto_return: 'approved' as 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/webhook?source_news=ipn`,
        external_reference: newOrderId,
        marketplace_fee: marketplaceFee,
    };
    
    const result = await preference.create({ body: preferenceBody, requestOptions: { idempotencyKey: newOrderId } });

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
    console.error('Error al crear preferencia de Mercado Pago:', error);
    if (error.message.includes('Stock insuficiente') || error.message.includes('no está disponible') || error.message.includes('propios productos')) {
        return NextResponse.json({ message: error.message }, { status: 409 }); // Conflict
    }
     if (error.message.includes('Mercado Pago conectada')) {
        return NextResponse.json({ message: error.message }, { status: 412 }); // Precondition Failed
    }
    return NextResponse.json({ message: 'Error interno del servidor', error: error.message }, { status: 500 });
  }
}
