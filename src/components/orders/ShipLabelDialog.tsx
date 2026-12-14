import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Printer, Truck } from "lucide-react";

interface ShipLabelDialogProps {
  order: {
    id: string;
    customer_name?: string | null;
    customer_address?: string | null;
  } | null;
  onClose: () => void;
  onLabelCreated: (orderId: string, trackingNumber: string, labelUrl: string) => void;
  /** Which record the label belongs to; ambassador packages use their own id key. */
  idKey?: "order_id" | "ambassador_shipment_id";
}

interface Rate {
  object_id: string;
  provider: string;
  servicelevel: string;
  amount: string;
  currency: string;
  days?: number;
}

interface ShippingSettings {
  id: string;
  from_name: string;
  from_street1: string;
  from_city: string;
  from_state: string;
  from_zip: string;
  from_phone: string;
  from_email: string;
  default_weight_oz: number;
  default_length_in: number;
  default_width_in: number;
  default_height_in: number;
}

export const ShipLabelDialog = ({ order, onClose, onLabelCreated, idKey = "order_id" }: ShipLabelDialogProps) => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<ShippingSettings | null>(null);
  const [weight, setWeight] = useState("4");
  const [length, setLength] = useState("9");
  const [width, setWidth] = useState("6");
  const [height, setHeight] = useState("1");
  const [fromStreet, setFromStreet] = useState("");
  const [fromCity, setFromCity] = useState("");
  const [fromState, setFromState] = useState("");
  const [fromZip, setFromZip] = useState("");
  const [rates, setRates] = useState<Rate[]>([]);
  const [step, setStep] = useState<"form" | "rates">("form");
  const [loading, setLoading] = useState(false);
  const [buyingRateId, setBuyingRateId] = useState<string | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [toStreet, setToStreet] = useState("");
  const [toCity, setToCity] = useState("");
  const [toState, setToState] = useState("");
  const [toZip, setToZip] = useState("");

  useEffect(() => {
    if (!order) return;
    setStep("form");
    setRates([]);
    {
      const parts = (order.customer_address || "").split(/[,\n]/).map((p) => p.trim()).filter(Boolean);
      let street = parts[0] || "", city = "", st = "", zip = "";
      for (const p of parts.slice(1)) {
        const m = p.match(/^([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
        if (m) { st = m[1].toUpperCase(); zip = m[2]; continue; }
        if (/^\d{5}(-\d{4})?$/.test(p)) { zip = p; continue; }
        if (/^[A-Za-z]{2}$/.test(p)) { if (!st && !/^us$/i.test(p)) st = p.toUpperCase(); continue; }
        if (/^(usa|united states)$/i.test(p)) continue;
        if (!city) city = p; else if (p !== city && !p.includes(city)) street += `, ${p}`;
      }
      setToStreet(street); setToCity(city); setToState(st); setToZip(zip);
    }
    supabase
      .from("shipping_settings")
      .select("*")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setSettings(data as ShippingSettings);
          setWeight(String(data.default_weight_oz));
          setLength(String(data.default_length_in));
          setWidth(String(data.default_width_in));
          setHeight(String(data.default_height_in));
          setFromStreet(data.from_street1 || "");
          setFromCity(data.from_city || "");
          setFromState(data.from_state || "");
          setFromZip(data.from_zip || "");
        }
      });
  }, [order]);

  const saveSettings = async () => {
    if (!settings) return;
    await supabase
      .from("shipping_settings")
      .update({
        from_street1: fromStreet,
        from_city: fromCity,
        from_state: fromState,
        from_zip: fromZip,
        default_weight_oz: Number(weight) || 4,
        default_length_in: Number(length) || 9,
        default_width_in: Number(width) || 6,
        default_height_in: Number(height) || 1,
      })
      .eq("id", settings.id);
  };

  const getRates = async () => {
    if (!order) return;
    if (!fromStreet || !fromCity || !fromState || !fromZip) {
      toast({ title: "Missing return address", description: "Fill in your ship-from address first.", variant: "destructive" });
      return;
    }
    if (!toStreet || !toCity || !toState || !toZip) {
      toast({ title: "Missing delivery address", description: "Fill in the customer's street, city, state and ZIP.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await saveSettings();
      const { data, error } = await supabase.functions.invoke("shippo-label", {
        body: {
          action: "rates",
          [idKey]: order.id,
          weight_oz: Number(weight) || 4,
          length: Number(length) || 9,
          width: Number(width) || 6,
          height: Number(height) || 1,
          address_to: { street1: toStreet, city: toCity, state: toState, zip: toZip },
        },
      });
      if (error) throw new Error((data as any)?.error || error.message);
      if ((data as any)?.error) throw new Error((data as any).error);
      const list = ((data as any)?.rates || []) as Rate[];
      setTestMode(Boolean((data as any)?.test_mode));
      if (list.length === 0) throw new Error("No USPS rates available for this address. Check the customer address.");
      setRates(list);
      setStep("rates");
    } catch (err: any) {
      toast({ title: "Could not get rates", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const buyLabel = async (rate: Rate) => {
    if (!order) return;
    setBuyingRateId(rate.object_id);
    try {
      const { data, error } = await supabase.functions.invoke("shippo-label", {
        body: { action: "buy", [idKey]: order.id, rate_id: rate.object_id, rate_amount: rate.amount },
      });
      if (error) throw new Error((data as any)?.error || error.message);
      if ((data as any)?.error) throw new Error((data as any).error);
      const labelUrl = (data as any).label_url;
      const tracking = (data as any).tracking_number;
      const isTest = Boolean((data as any)?.test_mode);
      toast({
        title: isTest ? "Test label created" : "Label purchased",
        description: isTest
          ? "This is not valid USPS postage or tracking."
          : `Tracking: ${tracking} — use Print Label to print or save it.`,
      });
      if (!isTest) onLabelCreated(order.id, tracking, labelUrl);
      onClose();
    } catch (err: any) {
      toast({ title: "Label purchase failed", description: err.message, variant: "destructive" });
    } finally {
      setBuyingRateId(null);
    }
  };

  return (
    <Dialog open={!!order} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Buy USPS Label
          </DialogTitle>
        </DialogHeader>
        {order && step === "form" && (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Shipping to: <span className="font-medium text-foreground">{order.customer_name}</span>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Ship to</Label>
              <Input placeholder="Street address" value={toStreet} onChange={(e) => setToStreet(e.target.value)} />
              <div className="grid grid-cols-3 gap-2">
                <Input placeholder="City" value={toCity} onChange={(e) => setToCity(e.target.value)} />
                <Input placeholder="State" value={toState} onChange={(e) => setToState(e.target.value.toUpperCase())} maxLength={2} />
                <Input placeholder="ZIP" value={toZip} onChange={(e) => setToZip(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Ship from (saved for next time)</Label>
              <Input placeholder="Street address" value={fromStreet} onChange={(e) => setFromStreet(e.target.value)} />
              <div className="grid grid-cols-3 gap-2">
                <Input placeholder="City" value={fromCity} onChange={(e) => setFromCity(e.target.value)} className="col-span-1" />
                <Input placeholder="State" value={fromState} onChange={(e) => setFromState(e.target.value)} maxLength={2} />
                <Input placeholder="ZIP" value={fromZip} onChange={(e) => setFromZip(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Package</Label>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <Label className="text-xs">Weight (oz)</Label>
                  <Input type="number" min="1" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">L (in)</Label>
                  <Input type="number" min="1" value={length} onChange={(e) => setLength(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">W (in)</Label>
                  <Input type="number" min="1" value={width} onChange={(e) => setWidth(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">H (in)</Label>
                  <Input type="number" min="1" value={height} onChange={(e) => setHeight(e.target.value)} />
                </div>
              </div>
            </div>
            <Button className="w-full" onClick={getRates} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Get USPS Rates
            </Button>
          </div>
        )}
        {order && step === "rates" && (
          <div className="space-y-3">
            {testMode ? (
              <div className="rounded-md border border-yellow-500 bg-yellow-100 p-3 text-sm text-yellow-950 dark:bg-yellow-400/15 dark:text-yellow-200">
                Test mode — these labels are free tests, not valid USPS postage. The tracking number will not be saved.
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Pick a rate — the label is charged to your Shippo account.</p>
            )}
            {rates.map((r) => (
              <button
                key={r.object_id}
                onClick={() => buyLabel(r)}
                disabled={!!buyingRateId}
                className="w-full flex items-center justify-between rounded-lg border p-3 text-left hover:bg-accent transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="font-medium text-sm">{r.servicelevel}</div>
                  <div className="text-xs text-muted-foreground">{r.days ? `${r.days} business day${r.days === 1 ? "" : "s"}` : "USPS"}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">${Number(r.amount).toFixed(2)}</span>
                  {buyingRateId === r.object_id && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </button>
            ))}
            <Button variant="ghost" className="w-full" onClick={() => setStep("form")}>
              ← Change package details
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const getLabelBlob = async (orderId: string, idKey: string = "order_id"): Promise<Blob> => {
  const { data, error } = await supabase.functions.invoke("shippo-label", {
    body: { action: "download", [idKey]: orderId },
  });
  if (error) throw error;
  const encoded = (data as { pdf_base64?: string } | null)?.pdf_base64;
  if (!encoded) throw new Error("The label file could not be downloaded.");
  const binary = window.atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: "application/pdf" });
};

// On iPhone/iPad the share sheet offers Print and Save to Files; on desktop
// the PDF opens in a new tab ready to print.
const presentLabelPdf = async (orderId: string, idKey?: string) => {
  const blob = await getLabelBlob(orderId, idKey);
  const fileName = `shipping-label-${orderId.slice(0, 8)}.pdf`;
  const nav = navigator as any;
  if (typeof nav.share === "function" && nav.canShare) {
    const file = new File([blob], fileName, { type: "application/pdf" });
    if (nav.canShare({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: "USPS shipping label" });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return; // user closed the share sheet
        // fall through to download
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

export const PrintLabelButton = ({ orderId, compactOnMobile = false, idKey }: { orderId: string; compactOnMobile?: boolean; idKey?: "order_id" | "ambassador_shipment_id" }) => {
  const [opening, setOpening] = useState(false);
  const { toast } = useToast();
  return (
    <Button
      variant="outline"
      size={compactOnMobile ? "sm" : "default"}
      className={compactOnMobile ? "h-9 w-9 shrink-0 p-0 sm:w-auto sm:px-3" : undefined}
      title="Print label"
      aria-label="Print label"
      disabled={opening}
      onClick={async () => {
        setOpening(true);
        try {
          await presentLabelPdf(orderId, idKey);
        } catch (err: any) {
          toast({ title: "Label not opened", description: err?.message || "Please try again.", variant: "destructive" });
        }
        finally { setOpening(false); }
      }}
    >
      {opening ? <Loader2 className={`h-4 w-4 animate-spin ${compactOnMobile ? "sm:mr-2" : "mr-2"}`} /> : <Printer className={`h-4 w-4 ${compactOnMobile ? "sm:mr-2" : "mr-2"}`} />}
      <span className={compactOnMobile ? "hidden sm:inline" : undefined}>Print Label</span>
    </Button>
  );
};
