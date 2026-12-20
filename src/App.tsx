import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { uploadGroceryImage } from "./uploadGroceryImage";

type Item = {
  id: string;
  name: string;
  category: "Fruits" | "Vegetables" | "Grocery";
  image_url: string;
  price_per_kg_paise: number;
  discount_pct: number;
  stock_grams: number;
  is_available: boolean;
};

type Settings = {
  banner_enabled: boolean;
  banner_text: string;
  access_gate_enabled: boolean;
  access_start_time: string;
  access_end_time: string;
  access_link_label: string;
  access_link_url: string;
  delivery_enabled: boolean;
  delivery_cost_paise: number;
  preferred_slot_enabled: boolean;
  preferred_slot_label: string;
  preferred_slot_fee_paise: number;
};

function isWindowOpen(settings: Settings | null): boolean {
  if (!settings || !settings.access_gate_enabled) return true;
  const nowIst = new Date().toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const start = settings.access_start_time.slice(0, 5);
  const end = settings.access_end_time.slice(0, 5);
  return start <= end ? nowIst >= start && nowIst <= end : nowIst >= start || nowIst <= end;
}

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const isAdminRoute = hash === "#admin";

  const [settings, setSettings] = useState<Settings | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState<string>("All");
  const [cartGrams, setCartGrams] = useState<Record<string, number>>({});
  const [customerId, setCustomerId] = useState("");
  const [address, setAddress] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [useSlot, setUseSlot] = useState(false);
  const [invoice, setInvoice] = useState<any>(null);
  const [msg, setMsg] = useState("");

  // Admin state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "",
    category: "Vegetables" as Item["category"],
    image_url: "",
    price_kg: "80",
    discount_pct: "0",
    stock_kg: "5",
  });

  async function loadAll() {
    const [{ data: s }, { data: list }] = await Promise.all([
      supabase.from("store_settings").select("*").eq("id", 1).single(),
      supabase.from("items").select("*").order("name"),
    ]);
    if (s) setSettings(s as Settings);
    if (list) setItems(list as Item[]);
  }

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    void loadAll();
    supabase.auth.getSession().then(({ data }) => setSessionUser(data.session?.user.email ?? null));

    const channel = supabase
      .channel("live-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadAll();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const visibleItems = useMemo(
    () => items.filter((i) => category === "All" || i.category === category),
    [items, category]
  );

  const itemsTotalPaise = useMemo(() => {
    return items.reduce((sum, item) => {
      const grams = cartGrams[item.id] || 0;
      if (!grams) return sum;
      const base100 = item.price_per_kg_paise / 10;
      const disc100 = base100 * (1 - Number(item.discount_pct) / 100);
      return sum + Math.round(disc100 * (grams / 100));
    }, 0);
  }, [items, cartGrams]);

  const deliveryPaise = settings?.delivery_enabled ? settings.delivery_cost_paise : 0;
  const slotPaise = settings?.preferred_slot_enabled && useSlot ? settings.preferred_slot_fee_paise : 0;
  const grandTotalPaise = itemsTotalPaise + deliveryPaise + slotPaise;
  const windowOpen = isWindowOpen(settings);

  async function placeOrder() {
    setMsg("");
    const payloadItems = Object.entries(cartGrams)
      .filter(([, g]) => g >= 100)
      .map(([item_id, grams]) => ({ item_id, grams }));

    const { data, error } = await supabase.rpc("place_cod_order", {
      p_idempotency_key: crypto.randomUUID(),
      p_customer_id: customerId,
      p_address_text: address,
      p_map_url: mapUrl || null,
      p_use_preferred_slot: useSlot,
      p_items: payloadItems,
    });

    if (error) return setMsg(error.message);
    setInvoice(data);
    setCartGrams({});
  }

  async function signInAdmin() {
    setMsg("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg(error.message);
    setSessionUser(data.user.email ?? null);
  }

  async function signOutAdmin() {
    setMsg("");
    const { error } = await supabase.auth.signOut();
    if (error) return setMsg(error.message);
    setSessionUser(null);
  }

  async function saveItem() {
    setMsg("");
    if (!newItem.name.trim()) return setMsg("Enter an item name.");
    const { error } = await supabase.from("items").insert({
      name: newItem.name.trim(),
      category: newItem.category,
      image_url: newItem.image_url,
      price_per_kg_paise: Math.round(Number(newItem.price_kg) * 100),
      discount_pct: Number(newItem.discount_pct) || 0,
      stock_grams: Math.round(Number(newItem.stock_kg) * 1000),
      is_available: true,
    });
    if (error) return setMsg(error.message);
    setMsg("Item saved!");
    setNewItem((prev) => ({ ...prev, name: "", image_url: "" }));
    await loadAll();
  }

  if (isAdminRoute) {
    return (
      <div style={{ maxWidth: 720, margin: "20px auto", fontFamily: "sans-serif", padding: 12 }}>
        <a href="#">← Back to Customer Store</a>
        <h2>Admin Panel</h2>
        {!sessionUser ? (
          <div style={{ display: "grid", gap: 8, maxWidth: 320 }}>
            <input placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button onClick={signInAdmin}>Login</button>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
              <span>Signed in as {sessionUser}</span>
              <button onClick={signOutAdmin}>Logout</button>
            </div>
            <h3>Add Daily Item</h3>
            <div style={{ display: "grid", gap: 8, maxWidth: 420 }}>
              <input
                placeholder="Name (e.g. Tomato)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              />
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value as Item["category"] })}
              >
                <option>Vegetables</option>
                <option>Fruits</option>
                <option>Grocery</option>
              </select>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  setMsg("Compressing & uploading...");
                  try {
                    const url = await uploadGroceryImage(file, newItem.name || "item");
                    setNewItem((prev) => ({ ...prev, image_url: url }));
                    setMsg("Photo uploaded!");
                  } catch (err: any) {
                    setMsg(`Upload failed: ${err?.message || "unknown error"}`);
                  } finally {
                    setUploading(false);
                  }
                }}
              />
              {newItem.image_url && (
                <img
                  src={newItem.image_url}
                  alt="Preview"
                  style={{ width: 140, height: 96, objectFit: "cover", borderRadius: 6 }}
                />
              )}
              <input
                placeholder="Price per kg (₹)"
                value={newItem.price_kg}
                onChange={(e) => setNewItem({ ...newItem, price_kg: e.target.value })}
              />
              <input
                placeholder="Discount %"
                value={newItem.discount_pct}
                onChange={(e) => setNewItem({ ...newItem, discount_pct: e.target.value })}
              />
              <input
                placeholder="Stock in kg"
                value={newItem.stock_kg}
                onChange={(e) => setNewItem({ ...newItem, stock_kg: e.target.value })}
              />
              <button disabled={uploading} onClick={saveItem}>
                Save Item
              </button>
            </div>
          </div>
        )}
        {msg && <p>{msg}</p>}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", fontFamily: "sans-serif", padding: 12 }}>
      {settings?.banner_enabled && (
        <div style={{ background: "#fef3c7", padding: 10, marginBottom: 10 }}>{settings.banner_text}</div>
      )}

      {settings?.access_gate_enabled && (
        <div style={{ background: "#eef2ff", padding: 10, marginBottom: 10 }}>
          <strong>{settings.access_link_label}</strong> ({settings.access_start_time} – {settings.access_end_time} IST) —{" "}
          {windowOpen ? "OPEN" : "VIEW ONLY (Closed)"}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Village Grocery</h1>
        <a href="#admin">Admin</a>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {["All", "Fruits", "Vegetables", "Grocery"].map((c) => (
          <button key={c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
        {visibleItems.map((item) => {
          const soldOut = !item.is_available || item.stock_grams <= 0;
          const per100 = (item.price_per_kg_paise / 1000) * (1 - Number(item.discount_pct) / 100);
          return (
            <div key={item.id} style={{ border: "1px solid #ddd", padding: 10, borderRadius: 8 }}>
              {item.image_url && (
                <img src={item.image_url} alt={item.name} style={{ width: "100%", height: 120, objectFit: "cover" }} />
              )}
              <h3>{item.name}</h3>
              <p>
                ₹{per100.toFixed(2)} / 100g {item.discount_pct > 0 ? `(${item.discount_pct}% off)` : ""}
              </p>
              <p>
                Stock: {item.stock_grams}g {soldOut ? "• Out of stock" : ""}
              </p>
              <select
                disabled={soldOut || !windowOpen}
                value={cartGrams[item.id] || 0}
                onChange={(e) => setCartGrams({ ...cartGrams, [item.id]: Number(e.target.value) })}
              >
                <option value={0}>0g</option>
                <option value={100}>100g</option>
                <option value={250}>250g</option>
                <option value={500}>500g</option>
                <option value={1000}>1000g (1kg)</option>
              </select>
            </div>
          );
        })}
      </div>

      <hr style={{ margin: "20px 0" }} />
      <h2>COD Checkout (Before 6 PM IST → By 8 AM Next Day)</h2>
      <div style={{ display: "grid", gap: 8, maxWidth: 420 }}>
        <input placeholder="Customer ID" value={customerId} onChange={(e) => setCustomerId(e.target.value)} />
        <input placeholder="Delivery Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <input placeholder="Google Maps Link (optional)" value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} />
        {settings?.preferred_slot_enabled && (
          <label>
            <input type="checkbox" checked={useSlot} onChange={(e) => setUseSlot(e.target.checked)} />
            {settings.preferred_slot_label} (+₹{(settings.preferred_slot_fee_paise / 100).toFixed(2)})
          </label>
        )}
        <p>
          Payment: <strong>COD (Default)</strong> | Delivery: ₹{(deliveryPaise / 100).toFixed(2)} | Total:{" "}
          <strong>₹{(grandTotalPaise / 100).toFixed(2)}</strong>
        </p>
        <button disabled={!windowOpen || itemsTotalPaise === 0} onClick={placeOrder}>
          Submit COD Order
        </button>
      </div>

      {msg && <p style={{ color: "crimson" }}>{msg}</p>}

      {invoice && (
        <div style={{ border: "2px solid #111", padding: 14, marginTop: 16 }}>
          <h3>Invoice — Order #{String(invoice.order_id).slice(0, 8)}</h3>
          <p>Total: ₹{(invoice.total_paise / 100).toFixed(2)} (COD)</p>
          <p>
            Promised Delivery:{" "}
            {new Date(invoice.promised_delivery_by).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
          </p>
          <button onClick={() => window.print()}>Print / Save PDF Invoice</button>
        </div>
      )}
    </div>
  );
}
