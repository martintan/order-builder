import { Card, CardContent } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";

export function CostSummarySkeleton() {
  return (
    <div>
      <h2 className="text-lg font-medium text-muted-foreground mb-4">
        Cost summary
      </h2>
      <Card>
        <CardContent className="py-0">
          <div className="flex items-end justify-between py-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-12" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
          <div className="border-t py-4 space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-14" />
            </div>
            <div className="border-t pt-2 flex justify-between">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
