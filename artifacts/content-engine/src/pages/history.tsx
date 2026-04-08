import { useState } from "react";
import { 
  useGetContentHistory, 
  getGetContentHistoryQueryKey, 
  useDeleteHistoryItem,
  useGetContentStats
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Trash2, Loader2, BarChart2, MessageSquare, Target, Clock, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { SiInstagram, SiYoutube } from "react-icons/si";
import { Linkedin, Twitter } from "lucide-react";

export default function History() {
  const { data: historyData, isLoading } = useGetContentHistory();
  const { data: stats } = useGetContentStats();
  const deleteMutation = useDeleteHistoryItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getGetContentHistoryQueryKey() });
        if (selectedItem?.id === id) setSelectedItem(null);
      },
      onError: () => toast({ variant: "destructive", title: "Failed to delete" })
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Content History</h1>
          <p className="text-muted-foreground">Your past generations and performance stats.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel p-5 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <BarChart2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Generations</p>
              <p className="text-2xl font-bold">{stats.totalGenerations}</p>
            </div>
          </div>
          <div className="glass-panel p-5 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Top Format</p>
              <p className="text-2xl font-bold capitalize">{stats.topContentType || "-"}</p>
            </div>
          </div>
          <div className="glass-panel p-5 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-500">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Top Tone</p>
              <p className="text-2xl font-bold capitalize">{stats.topTone || "-"}</p>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : historyData?.items.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <Clock className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2 text-white">No history yet</h3>
          <p className="text-white/50 max-w-sm text-sm">Generate some content to see it appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {historyData?.items.map((item) => (
            <div 
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className="glass-panel rounded-2xl p-5 cursor-pointer hover:bg-white/10 transition-colors group relative"
            >
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={(e) => handleDelete(item.id, e)}
                disabled={deleteMutation.isPending}
              >
                <Trash2 className="w-4 h-4" />
              </Button>

              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">
                  {item.contentType}
                </Badge>
                <Badge variant="outline" className="border-white/10 text-white/70">
                  {item.tone}
                </Badge>
              </div>

              <p className="text-white/90 font-medium mb-6 line-clamp-3 leading-relaxed">
                "{item.idea}"
              </p>

              <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-4 mt-auto">
                <span>{format(new Date(item.createdAt), 'MMM d, yyyy')}</span>
                <div className="flex items-center gap-2">
                  <Twitter className="w-3 h-3" />
                  <Linkedin className="w-3 h-3" />
                  <SiInstagram className="w-3 h-3" />
                  <SiYoutube className="w-3 h-3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto glass-panel border-l-border/50 sm:p-8">
          {selectedItem && (
            <>
              <SheetHeader className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">{selectedItem.contentType}</Badge>
                  <Badge variant="outline" className="border-white/10">{selectedItem.tone}</Badge>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {format(new Date(selectedItem.createdAt), 'PPp')}
                  </span>
                </div>
                <SheetTitle className="text-xl">Original Idea</SheetTitle>
                <SheetDescription className="text-base text-white/80">
                  {selectedItem.idea}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-8">
                {/* Twitter */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-white/90">
                    <Twitter className="w-4 h-4 text-gray-100" />
                    <h3 className="font-semibold">Twitter Thread</h3>
                  </div>
                  <div className="glass-panel rounded-xl p-4 space-y-4 text-sm">
                    {selectedItem.content.twitter.tweets.map((t: string, i: number) => (
                      <div key={i} className="pb-3 border-b border-border/30 last:border-0 last:pb-0 text-white/80">
                        {t}
                      </div>
                    ))}
                  </div>
                </div>

                {/* LinkedIn */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-white/90">
                    <Linkedin className="w-4 h-4 text-blue-500" />
                    <h3 className="font-semibold">LinkedIn Post</h3>
                  </div>
                  <div className="glass-panel rounded-xl p-4 text-sm text-white/80 whitespace-pre-wrap">
                    {selectedItem.content.linkedin.post}
                  </div>
                </div>

                {/* Instagram */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-white/90">
                    <SiInstagram className="w-4 h-4 text-pink-500" />
                    <h3 className="font-semibold">Instagram</h3>
                  </div>
                  <div className="glass-panel rounded-xl p-4 text-sm text-white/80 whitespace-pre-wrap">
                    <p className="mb-4">{selectedItem.content.instagram.caption}</p>
                    <p className="text-primary/80">{selectedItem.content.instagram.hashtags}</p>
                  </div>
                </div>

                {/* YouTube */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-white/90">
                    <SiYoutube className="w-4 h-4 text-red-500" />
                    <h3 className="font-semibold">YouTube Shorts</h3>
                  </div>
                  <div className="glass-panel rounded-xl p-4 text-sm text-white/80 space-y-4 whitespace-pre-wrap">
                    <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg text-white">
                      <span className="text-xs font-bold text-primary block mb-1">HOOK</span>
                      {selectedItem.content.youtube.hook}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-muted-foreground block mb-1">SCRIPT</span>
                      {selectedItem.content.youtube.script}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
