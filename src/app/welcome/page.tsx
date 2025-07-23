
"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UtensilsCrossed, ShoppingBag, Bike, Loader2 } from "lucide-react";
import type { UserProfile, UserRole } from "@/types";
import { AuthLoader } from "@/components/auth-loader";

export default function WelcomePage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [existingProfileCheck, setExistingProfileCheck] = useState(true);

    useEffect(() => {
        // Al cargar, verificar si el usuario ya tiene un perfil para evitar que
        // un usuario existente que llega aquí por error se quede atascado.
        if (user) {
            const checkProfile = async () => {
                const userRef = doc(db, "users", user.uid);
                const docSnap = await getDoc(userRef);
                if (docSnap.exists()) {
                    // Si el perfil ya existe, no debería estar aquí. Redirigir a la página principal.
                    router.push('/');
                } else {
                    // No hay perfil, puede quedarse.
                    setExistingProfileCheck(false);
                }
            };
            checkProfile();
        } else if (!authLoading) {
            // Si no hay usuario y la carga de auth ha terminado, redirigir a login.
            router.push('/login');
        }
    }, [user, authLoading, router]);

    const handleRoleSelection = async (role: UserRole) => {
        if (!user || isSubmitting) return;
        setIsSubmitting(true);
        
        try {
            const userRef = doc(db, "users", user.uid);
            
            const newUserProfile: UserProfile = {
                id: user.uid,
                name: user.displayName || user.email?.split('@')[0] || 'Usuario Anónimo',
                email: user.email!,
                phone: user.phoneNumber || '',
                role: role,
                reputation: { average: 0, count: 0 },
            };

            if (role === 'seller') {
                const sellerRef = doc(db, "sellers", user.uid);
                await setDoc(sellerRef, {
                    id: user.uid,
                    name: newUserProfile.name,
                    avatar: user.photoURL || `https://placehold.co/100x100.png`,
                    sellerType: 'cocinero',
                    bio: '',
                    phone: '',
                    address: '',
                    shippingPrice: 0,
                    reputation: { average: 0, count: 0 }
                });
                newUserProfile.sellerId = user.uid;
            } else if (role === 'delivery') {
                 await setDoc(doc(db, "deliveryPersons", user.uid), {
                    id: user.uid,
                    name: newUserProfile.name,
                    email: user.email,
                    phone: '',
                    avatar: user.photoURL || `https://placehold.co/100x100.png`,
                    isAvailable: false,
                    rating: { average: 0, count: 0 }
                });
            } else if (role === 'buyer') {
                 await setDoc(doc(db, "buyers", user.uid), {
                    id: user.uid,
                    name: newUserProfile.name,
                    email: user.email,
                    phone: '',
                    role: 'buyer',
                    reputation: { average: 0, count: 0 }
                });
            }
            
            // Paso crucial: crear el documento del perfil de usuario.
            await setDoc(userRef, newUserProfile);

            // Redirigir explícitamente DESPUÉS de que todo se haya creado.
            if (role === 'seller') {
                router.push('/dashboard/vendedor?new_seller=true');
            } else if (role === 'delivery') {
                router.push('/dashboard/repartidor');
            } else if (role === 'buyer') {
                 router.push('/dashboard/comprador');
            } else {
                 router.push('/');
            }

        } catch (error) {
            console.error("Error creating user profile:", error);
            setIsSubmitting(false);
        }
    };

    if (authLoading || existingProfileCheck) {
        return <AuthLoader />;
    }

    return (
        <div className="container mx-auto flex flex-col items-center justify-center min-h-screen p-4 text-center">
            <div className="w-full max-w-2xl">
                <h1 className="text-3xl sm:text-5xl font-bold font-headline mb-4">
                    ¡Te damos la bienvenida a SaborLocalRC!
                </h1>
                <p className="text-lg sm:text-xl text-muted-foreground mb-12">
                    Para empezar, contanos cómo querés usar la plataforma.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                    <Card 
                        className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
                        onClick={() => handleRoleSelection('buyer')}
                    >
                        <ShoppingBag className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-2xl font-bold font-headline mb-2">
                            Quiero Comprar
                        </h2>
                        <p className="text-muted-foreground mb-6 flex-grow">
                            Descubrí sabores únicos cerca tuyo.
                        </p>
                        <Button size="lg" className="w-full font-bold" disabled={isSubmitting}>
                             {isSubmitting ? <Loader2 className="animate-spin"/> : 'Elegir'}
                        </Button>
                    </Card>
                    <Card 
                        className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
                        onClick={() => handleRoleSelection('seller')}
                    >
                        <UtensilsCrossed className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-2xl font-bold font-headline mb-2">
                            Quiero Vender
                        </h2>
                        <p className="text-muted-foreground mb-6 flex-grow">
                            Creá tu tienda online gratis y llegá a más clientes.
                        </p>
                         <Button size="lg" className="w-full font-bold" disabled={isSubmitting}>
                             {isSubmitting ? <Loader2 className="animate-spin"/> : 'Elegir'}
                        </Button>
                    </Card>
                    <Card 
                        className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
                        onClick={() => handleRoleSelection('delivery')}
                    >
                        <Bike className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-2xl font-bold font-headline mb-2">
                            Soy Repartidor
                        </h2>
                        <p className="text-muted-foreground mb-6 flex-grow">
                            Ganá dinero en tu tiempo libre entregando pedidos.
                        </p>
                        <Button size="lg" className="w-full font-bold" disabled={isSubmitting}>
                             {isSubmitting ? <Loader2 className="animate-spin"/> : 'Elegir'}
                        </Button>
                    </Card>
                </div>
            </div>
        </div>
    );
}
