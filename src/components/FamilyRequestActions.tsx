import { useState } from "react";
import { CheckCircle2, XCircle, Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Fn = "accept_family_request" | "decline_family_request" | "block_family_request";

interface Props {
  connectionId: string;
  /** Name of the requester, used in confirmations and toasts. */
  name?: string;
  /** Show the Block action alongside Accept / Decline. */
  showBlock?: boolean;
  size?: "sm" | "md";
  /** Called with the new status once the server confirms the change. */
  onDone?: (status: "accepted" | "declined" | "blocked") => void;
}

const rpc = (fn: Fn, connectionId: string) =>
  (supabase.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>)(
    fn,
    { _connection_id: connectionId }
  );

const FamilyRequestActions = ({ connectionId, name, showBlock = false, size = "md", onDone }: Props) => {
  const [busy, setBusy] = useState<Fn | null>(null);
  const [confirm, setConfirm] = useState<Fn | null>(null);

  const run = async (fn: Fn) => {
    if (busy) return; // one action per tap, no double-fire
    setBusy(fn);
    const { error } = await rpc(fn, connectionId);
    setBusy(null);
    if (error) {
      toast.error(
        error.message === "forbidden"
          ? "Couldn't accept — you are not the recipient of this request."
          : error.message === "not found"
          ? "This request no longer exists."
          : `Couldn't complete — ${error.message}`
      );
      return;
    }
    if (fn === "accept_family_request") {
      toast.success(`You're now connected with ${name || "this member"}`);
      onDone?.("accepted");
    } else if (fn === "decline_family_request") {
      toast.success("Request declined");
      onDone?.("declined");
    } else {
      toast.success("Sender blocked");
      onDone?.("blocked");
    }
  };

  const pad = size === "sm" ? "text-xs px-3 py-1.5" : "text-sm";
  const label = (fn: Fn, text: string, Icon: typeof CheckCircle2) =>
    busy === fn ? <><Loader2 className="w-4 h-4 animate-spin" /> Working…</> : <><Icon className="w-4 h-4" /> {text}</>;

  return (
    <>
      <div className={`grid ${showBlock ? "grid-cols-3" : "grid-cols-2"} gap-2`}>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => run("accept_family_request")}
          className={`neumorphic-pill bg-green-500/10 text-green-600 dark:text-green-400 font-semibold ${pad} inline-flex items-center justify-center gap-1 disabled:opacity-60`}
        >
          {label("accept_family_request", "Accept", CheckCircle2)}
        </button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => setConfirm("decline_family_request")}
          className={`neumorphic-pill bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold ${pad} inline-flex items-center justify-center gap-1 disabled:opacity-60`}
        >
          {label("decline_family_request", "Decline", XCircle)}
        </button>
        {showBlock && (
          <button
            type="button"
            disabled={!!busy}
            onClick={() => setConfirm("block_family_request")}
            className={`neumorphic-pill bg-red-500/10 text-red-600 dark:text-red-400 font-semibold ${pad} inline-flex items-center justify-center gap-1 disabled:opacity-60`}
          >
            {label("block_family_request", "Block", Ban)}
          </button>
        )}
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "block_family_request" ? "Block" : "Decline"} this request from {name || "this member"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "block_family_request"
                ? "They will not be able to send you another request. This is kept in your history."
                : "The request is kept in history and the sender is notified. You can reconnect later."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const fn = confirm;
                setConfirm(null);
                if (fn) run(fn);
              }}
            >
              {confirm === "block_family_request" ? "Block" : "Decline"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default FamilyRequestActions;
