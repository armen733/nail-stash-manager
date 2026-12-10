import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Edit, Plus } from "lucide-react";

export interface Ambassador {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  address: string | null;
  status: string;
  notes: string | null;
}

const empty = { name: "", phone: "", email: "", instagram: "", address: "", status: "active", notes: "" };

export function AmbassadorFormDialog({ ambassador, onSaved }: { ambassador?: Ambassador; onSaved: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(ambassador ? {
      name: ambassador.name, phone: ambassador.phone || "", email: ambassador.email || "",
      instagram: ambassador.instagram || "", address: ambassador.address || "",
      status: ambassador.status, notes: ambassador.notes || "",
    } : empty);
  }, [open, ambassador]);

  const save = async () => {
    if (!form.name.trim()) { toast({ title: "Name is required", variant: "destructive" }); return; }
    setSaving(true);
    const row = {
      name: form.name.trim(), phone: form.phone.trim() || null, email: form.email.trim() || null,
      instagram: form.instagram.trim().replace(/^@/, "") || null, address: form.address.trim() || null,
      status: form.status, notes: form.notes.trim() || null,
    };
    const { error } = ambassador
      ? await supabase.from("ambassadors").update(row).eq("id", ambassador.id)
      : await supabase.from("ambassadors").insert(row);
    setSaving(false);
    if (error) { toast({ title: "Could not save", description: error.message, variant: "destructive" }); return; }
    toast({ title: ambassador ? "Ambassador updated" : "Ambassador added" });
    setOpen(false);
    onSaved();
  };

  const set = (k: keyof typeof empty) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {ambassador
          ? <Button variant="outline" size="sm"><Edit className="mr-2 h-4 w-4" />Edit</Button>
          : <Button><Plus className="mr-2 h-4 w-4" />Add Ambassador</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{ambassador ? "Edit Ambassador" : "Add Ambassador"}</DialogTitle>
          <DialogDescription>Contact and shipping details.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div><Label>Name *</Label><Input value={form.name} onChange={set("name")} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Phone</Label><Input value={form.phone} onChange={set("phone")} /></div>
            <div><Label>Instagram</Label><Input value={form.instagram} onChange={set("instagram")} placeholder="@handle" /></div>
          </div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={set("email")} /></div>
          <div><Label>Shipping address</Label><Input value={form.address} onChange={set("address")} placeholder="Street, City, ST 12345" /></div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={set("notes")} /></div>
          <Button className="w-full" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
