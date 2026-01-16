import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { UrlStatusBadge, UrlStatusDot } from "@/components/UrlStatusBadge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function UrlHistory() {
  const [, setLocation] = useLocation();
  const urlId = new URLSearchParams(window.location.search).get("id");

  const { data: url } = trpc.url.get.useQuery(
    { id: parseInt(urlId || "0") },
    { enabled: !!urlId }
  );

  const { data: history = [], isLoading: historyLoading } = trpc.url.history.useQuery(
    { id: parseInt(urlId || "0"), limit: 100 },
    { enabled: !!urlId }
  );

  if (!urlId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-lg text-muted-foreground mb-4">URL não encontrada</p>
          <Button onClick={() => setLocation("/dashboard")}>Voltar ao Dashboard</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container py-8 md:py-12">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => setLocation("/dashboard")}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>

          {url ? (
            <div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">
                Histórico de Verificações
              </h1>
              <p className="text-lg text-muted-foreground font-mono break-all">{url.url}</p>
            </div>
          ) : (
            <div className="h-12 bg-muted rounded animate-pulse" />
          )}
        </div>

        {/* History Timeline */}
        {historyLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : history.length === 0 ? (
          <Card className="p-12 text-center border-dashed">
            <p className="text-lg text-muted-foreground">Nenhuma verificação registrada</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {history.map((check, index) => (
              <Card key={check.id} className="p-4 border-0 shadow-md">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <UrlStatusDot status={check.status} />
                    {index < history.length - 1 && (
                      <div className="w-0.5 h-12 bg-border mt-2" />
                    )}
                  </div>

                  <div className="flex-1 pt-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <UrlStatusBadge
                          status={check.status}
                          statusCode={check.statusCode ?? undefined}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(check.checkedAt), "dd/MM/yyyy HH:mm:ss", {
                          locale: ptBR,
                        })}
                      </span>
                    </div>

                    {check.responseTime && (
                      <p className="text-xs text-muted-foreground">
                        Tempo de resposta: {check.responseTime}ms
                      </p>
                    )}

                    {check.errorMessage && (
                      <p className="text-xs text-destructive mt-1">{check.errorMessage}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
