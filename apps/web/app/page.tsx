"use client";

import { Suspense, useState } from "react";
import { OrderBuilder } from "@/components/order-builder";
import { ErrorBoundary } from "@workspace/ui/components/error-boundary";
import { fetchCatalog, type Catalog } from "@/lib/api";

export default function Home() {
  const [catalogPromise] = useState(() => fetchCatalog());

  return (
    <div className="max-w-6xl mx-auto py-8 px-8">
      <ErrorBoundary>
        <Suspense
          fallback={
            <p className="text-muted-foreground text-center py-20">
              Loading catalog...
            </p>
          }
        >
          <OrderBuilder catalogPromise={catalogPromise} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
