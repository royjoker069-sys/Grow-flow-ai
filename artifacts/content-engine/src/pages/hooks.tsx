import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGenerateHooks } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Copy, Check, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const formSchema = z.object({
  topic: z.string().min(3, "Topic must be at least 3 characters"),
  tone: z.enum(["Casual", "Professional", "Aggressive"])
});

export default function HooksGenerator() {
  const [hooks, setHooks] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const generateMutation = useGenerateHooks({
    mutation: {
      onSuccess: (data) => setHooks(data.hooks),
      onError: () => toast({ variant: "destructive", title: "Failed to generate hooks" })
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topic: "",
      tone: "Aggressive"
    }
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    generateMutation.mutate({ data: values });
  }

  const handleCopy = (hook: string, index: number) => {
    navigator.clipboard.writeText(hook);
    setCopiedIndex(index);
    toast({ title: "Copied hook to clipboard" });
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="text-center md:text-left">
        <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center justify-center md:justify-start gap-3">
          <Zap className="w-8 h-8 text-purple-400" />
          Viral Hook Generator
        </h1>
        <p className="text-muted-foreground">The first 3 seconds matter. Generate proven hooks that stop the scroll.</p>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-border/50">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-4 items-end">
            <FormField
              control={form.control}
              name="topic"
              render={({ field }) => (
                <FormItem className="flex-1 w-full">
                  <FormLabel className="text-white/80">Topic</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g. Why diets don't work..." 
                      className="bg-black/20 border-white/10 h-12"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="tone"
              render={({ field }) => (
                <FormItem className="w-full md:w-48">
                  <FormLabel className="text-white/80">Tone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-black/20 border-white/10 h-12">
                        <SelectValue placeholder="Select tone" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Casual">Casual</SelectItem>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Aggressive">Aggressive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              className="w-full md:w-auto h-12 bg-primary hover:bg-primary/90 text-white glow-primary px-8"
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Generate"
              )}
            </Button>
          </form>
        </Form>
      </div>

      <div className="space-y-4">
        <AnimatePresence>
          {generateMutation.isPending && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="glass-panel h-20 rounded-xl p-4 relative overflow-hidden">
                  <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                  <div className="h-4 w-3/4 bg-white/5 rounded mb-2" />
                  <div className="h-4 w-1/2 bg-white/5 rounded" />
                </div>
              ))}
            </motion.div>
          )}

          {!generateMutation.isPending && hooks.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {hooks.map((hook, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-panel p-5 rounded-xl flex items-start gap-4 group hover:bg-white/10 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-mono text-sm shrink-0">
                    {i + 1}
                  </div>
                  <p className="flex-1 text-white/90 text-lg leading-relaxed pt-1">
                    {hook}
                  </p>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleCopy(hook, i)}
                  >
                    {copiedIndex === i ? (
                      <Check className="w-5 h-5 text-green-500" />
                    ) : (
                      <Copy className="w-5 h-5 text-muted-foreground hover:text-white" />
                    )}
                  </Button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
