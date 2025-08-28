// src/app/__debug__/products/page.tsx
"use client";
import React, { useEffect, useState } from "react";
import { getFirestore, collectionGroup, query, where, orderBy, limit, getDocs, Timestamp } from "firebase/firestore";
import { app } from "@/lib/firebase";

const db = getFirestore(app);

export default function DebugProductsPage() {
  const [loading, setLoading] = useState(true);
  const [snapSize, setSnapSize] = useState<number | null>(null);
  const [sample, setSample] = useState<any[]>([]);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    const runProbe = async () => {
      console.log("DEBUG PAGE: Running Firestore probe...");
      try {
        const q = query(
          collectionGroup(db, "products"), 
          where("isActive", "==", true), 
          orderBy("createdAt", "desc"), 
          limit(50)
        );
        const snap = await getDocs(q);
        console.log(`DEBUG PAGE: Snapshot received, size: ${snap.size}`);
        setSnapSize(snap.size);
        const arr: any[] = [];
        snap.forEach((d) => {
          const data = d.data();
          // Convert Timestamp to a readable string for JSON.stringify
          if (data.createdAt instanceof Timestamp) {
            data.createdAt = data.createdAt.toDate().toISOString();
          }
          arr.push({ 
            id: d.id, 
            sellerId: d.ref.parent.parent?.id ?? 'Error: sellerId not found', 
            data: data 
          });
        });
        setSample(arr);
      } catch (e: any) {
        console.error("DEBUG PAGE: Firestore query failed", e);
        setError({
            name: e.name,
            code: e.code,
            message: e.message,
            stack: e.stack
        });
      } finally {
        setLoading(false);
      }
    };

    runProbe();
  }, []);

  return (
    <div style={{ fontFamily: 'monospace', padding: 24, background: '#111', color: '#eee' }}>
      <h1>DEBUG: collectionGroup(&quot;products&quot;)</h1>
      <hr style={{ borderColor: '#444' }}/>
      {loading && <p style={{ color: 'yellow' }}>Loading...</p>}
      
      {error && (
        <div>
            <h2 style={{ color: 'red' }}>ERROR</h2>
            <pre style={{ color: "red", background: '#222', padding: 12, borderRadius: 4, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {JSON.stringify(error, null, 2)}
            </pre>
        </div>
      )}

      {!loading && !error && (
        <div>
            <p>Snapshot Size: <strong style={{ color: snapSize && snapSize > 0 ? 'lightgreen' : 'orange' }}>{snapSize}</strong></p>
            <h3>Sample Documents:</h3>
            <pre style={{ maxHeight: '80vh', overflow: "auto", background: "#222", padding: 12, borderRadius: 4 }}>
                {JSON.stringify(sample, null, 2)}
            </pre>
        </div>
      )}
    </div>
  );
}
