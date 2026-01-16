import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Plus, Trash2, RotateCw, History } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { UrlStatusBadge, UrlStatusDot } from "@/components/UrlStatusBadge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useLocation } from "wouter";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [urlInput, setUrlInput] = useState("");
  const [isAddingUrl, setIsAddingUrl] = useState(false);

  // Queries
  const { data: urls = [], isLoading: urlsLoading, refetch: refetchUrls } = trpc.url.list.useQuery();

  // Mutations
  const addUrlMutation = trpc.url.add.useMutation({
    onSuccess: () => {
      setUrlInput("");
      toast.success("URL adicionada com sucesso!");
      refetchUrls();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao adicionar URL");
    },
  });

  const removeUrlMutation = trpc.url.remove.useMutation({
    onSuccess: () => {
      toast.success("URL removida com sucesso!");
      refetchUrls();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao remover URL");
    },
  });

  const checkUrlMutation = trpc.url.check.useMutation({
    onSuccess: () => {
      refetchUrls();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao verificar URL");
    },
  });

  const checkAllMutation = trpc.url.checkAll.useMutation({
    onSuccess: () => {
      toast.success("Todas as URLs foram verificadas!");
      refetchUrls();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao verificar URLs");
    },
  });

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      toast.error("Por favor, insira uma URL válida");
      return;
    }

    setIsAddingUrl(true);
    try {
      await addUrlMutation.mutateAsync({ url: urlInput });
    } finally {
      setIsAddingUrl(false);
    }
  };

  const handleRemoveUrl = (id: number) => {
    removeUrlMutation.mutate({ id });
  };

  const handleCheckUrl = (id: number) => {
    checkUrlMutation.mutate({ id });
  };

  const handleCheckAll = () => {
    checkAllMutation.mutate();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container py-8 md:py-12">
        {/* Header */}
        <div className="mb-8 md:mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
            Verificador de URLs
          </h1>
          <p className="text-lg text-muted-foreground">
            Monitore o status de suas URLs em tempo real
          </p>
        </div>

        {/* Add URL Form */}
        <Card className="mb-8 p-6 border-0 shadow-lg">
          <form onSubmit={handleAddUrl} className="flex gap-3">
            <Input
              type="url"
              placeholder="https://exemplo.com"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              disabled={isAddingUrl}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={isAddingUrl || !urlInput.trim()}
              className="gap-2"
            >
              {isAddingUrl ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adicionando...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Adicionar
                </>
              )}
            </Button>
          </form>
        </Card>

        {/* URLs List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">
              URLs Monitoradas ({urls.length})
            </h2>
            {urls.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleCheckAll}
                disabled={checkAllMutation.isPending}
                className="gap-2"
              >
                {checkAllMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  <>
                    <RotateCw className="w-4 h-4" />
                    Verificar Todas
                  </>
                )}
              </Button>
            )}
          </div>

          {urlsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : urls.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <p className="text-lg text-muted-foreground mb-2">
                Nenhuma URL adicionada ainda
              </p>
              <p className="text-sm text-muted-foreground">
                Comece adicionando uma URL no formulário acima
              </p>
            </Card>
          ) : (
            <div className="grid gap-4">
              {urls.map((url) => (
                <Card
                  key={url.id}
                  className="p-4 border-0 shadow-md hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <UrlStatusDot status={url.status} />
                        <p className="font-mono text-sm break-all text-foreground">
                          {url.url}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>
                          Status: <UrlStatusBadge status={url.status} statusCode={url.statusCode ?? undefined} />
                        </span>
                        {url.lastCheckedAt && (
                          <span>
                            Última verificação:{" "}
                            {format(new Date(url.lastCheckedAt), "dd/MM/yyyy HH:mm", {
                              locale: ptBR,
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setLocation(`/history?id=${url.id}`)}
                        className="gap-2"
                      >
                        <History className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCheckUrl(url.id)}
                        disabled={checkUrlMutation.isPending}
                        className="gap-2"
                      >
                        {checkUrlMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCw className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveUrl(url.id)}
                        disabled={removeUrlMutation.isPending}
                        className="text-destructive hover:text-destructive"
                      >
                        {removeUrlMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
