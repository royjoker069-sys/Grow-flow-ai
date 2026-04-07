import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGenerateContent, useGenerateVariations } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Copy, RefreshCw, Check } from "lucide-react";
import { SiInstagram, SiYoutube } from "react-icons/si";
import { Linkedin, Twitter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const formSchema = z.object({
  idea: z.string().min(5, "Idea must be at least 5 characters"),
  contentType: z.enum(["Educational", "Story", "Viral"]),
  tone: z.enum(["Casual", "Professional", "Aggressive"])
});

type PlatformContentProps = {
  platform: "instagram" | "youtube" | "twitter" | "linkedin";
  content: any;
  onRegenerate: () => void;
  isRegenerating: boolean;
};

function PlatformCard({ platform, content, onRegenerate, isRegenerating }: PlatformContentProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const getPlatformDetails = () => {
    switch (platform) {
      case "instagram": return { icon: SiInstagram, color: "text-pink-500", label: "Instagram" };
      case "youtube": return { icon: SiYoutube, color: "text-red-500", label: "YouTube Shorts" };
      case "twitter": return { icon: Twitter, color: "text-gray-100", label: "Twitter Thread" };
      case "linkedin": return { icon: Linkedin, color: "text-blue-500", label: "LinkedIn" };
    }
  };

  const { icon: Icon, color, label } = getPlatformDetails();

  const handleCopy = () => {
    let textToCopy = "";
    if (platform === "instagram") {
      textToCopy = `${content.caption}\n\n${content.hashtags}`;
    } else if (platform === "youtube") {
      textToCopy = `HOOK: ${content.hook}\n\nSCRIPT:\n${content.script}`;
    } else if (platform === "twitter") {
      textToCopy = content.tweets.join("\n\n");
    } else if (platform === "linkedin") {
      textToCopy = content.post;
    }

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel rounded-2xl overflow-hidden flex flex-col h-full relative group"
    >
      {isRegenerating && (
        <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      )}
      
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-white/5">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${color}`} />
          <span className="font-medium text-sm text-white/90">{label}</span>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onRegenerate} disabled={isRegenerating}>
            <RefreshCw className="w-4 h-4 text-muted-foreground hover:text-white" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCopy}>
            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-muted-foreground hover:text-white" />}
          </Button>
        </div>
      </div>
      
      <div className="p-5 flex-1 overflow-y-auto text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap font-sans">
        {platform === "instagram" && (
          <div className="space-y-4">
            <p className="text-white/80">{content.caption}</p>
            <p className="text-primary/80 text-xs">{content.hashtags}</p>
          </div>
        )}
        
        {platform === "youtube" && (
          <div className="space-y-4">
            <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg">
              <span className="text-xs font-bold text-primary uppercase tracking-wider mb-1 block">Hook</span>
              <p className="text-white/90 font-medium text-base">{content.hook}</p>
            </div>
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Script</span>
              <p className="text-white/80">{content.script}</p>
            </div>
          </div>
        )}
        
        {platform === "twitter" && (
          <div className="space-y-4">
            {content.tweets.map((tweet: string, i: number) => (
              <div key={i} className="pb-4 border-b border-border/30 last:border-0 last:pb-0">
                <span className="text-xs text-primary/70 font-mono mb-1 block">{i + 1}/{content.tweets.length}</span>
                <p className="text-white/80">{tweet}</p>
              </div>
            ))}
          </div>
        )}
        
        {platform === "linkedin" && (
          <p className="text-white/80">{content.post}</p>
        )}
      </div>
    </motion.div>
  );
}

export default function Generate() {
  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [regeneratingPlatform, setRegeneratingPlatform] = useState<string | null>(null);
  const { toast } = useToast();

  const generateMutation = useGenerateContent({
    mutation: {
      onSuccess: (data) => setGeneratedContent(data),
      onError: () => toast({ variant: "destructive", title: "Failed to generate content" })
    }
  });

  const variationMutation = useGenerateVariations({
    mutation: {
      onSuccess: (data) => {
        setGeneratedContent(data);
        setRegeneratingPlatform(null);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Failed to regenerate" });
        setRegeneratingPlatform(null);
      }
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      idea: "",
      contentType: "Educational",
      tone: "Professional"
    }
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    generateMutation.mutate({ data: values });
  }

  function handleRegenerate(platform: any) {
    if (!generatedContent) return;
    setRegeneratingPlatform(platform);
    variationMutation.mutate({
      data: {
        idea: generatedContent.idea,
        contentType: generatedContent.contentType as any,
        tone: generatedContent.tone as any,
        platform
      }
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Generate Content</h1>
        <p className="text-muted-foreground">Turn one idea into a complete multi-platform campaign.</p>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-border/50">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="idea"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/80">What's your idea?</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="e.g. 5 ways AI is changing frontend development..." 
                      className="resize-none h-24 bg-black/20 border-white/10 focus-visible:ring-primary"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="contentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/80">Content Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-black/20 border-white/10">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Educational">Educational</SelectItem>
                        <SelectItem value="Story">Story / Personal</SelectItem>
                        <SelectItem value="Viral">Viral / Controversial</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="tone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/80">Tone of Voice</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-black/20 border-white/10">
                          <SelectValue placeholder="Select tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Casual">Casual & Approachable</SelectItem>
                        <SelectItem value="Professional">Professional & Authoritative</SelectItem>
                        <SelectItem value="Aggressive">Punchy & Aggressive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button 
                type="submit" 
                size="lg" 
                className="bg-primary hover:bg-primary/90 text-white glow-primary px-8"
                disabled={generateMutation.isPending}
              >
                {generateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" /> Generate Campaign</>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      <AnimatePresence mode="wait">
        {generateMutation.isPending && !generatedContent && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {[1,2,3,4].map(i => (
              <div key={i} className="glass-panel h-64 rounded-2xl p-4 flex flex-col space-y-4 relative overflow-hidden">
                <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-md bg-white/5" />
                  <div className="h-4 w-24 bg-white/5 rounded" />
                </div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-full bg-white/5 rounded" />
                  <div className="h-4 w-5/6 bg-white/5 rounded" />
                  <div className="h-4 w-4/6 bg-white/5 rounded" />
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {generatedContent && !generateMutation.isPending && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-12"
          >
            {(["twitter", "linkedin", "instagram", "youtube"] as const).map((platform) => (
              <PlatformCard 
                key={platform}
                platform={platform} 
                content={generatedContent.content[platform]} 
                onRegenerate={() => handleRegenerate(platform)}
                isRegenerating={regeneratingPlatform === platform}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
