import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { Stethoscope, Calendar, MapPin, Star } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Doctor = {
  id: string;
  full_name: string;
  specialty: string;
  clinic_name: string | null;
  city: string | null;
  years_experience: number | null;
  rating: number | null;
  bio: string | null;
};

type Appt = {
  id: string;
  doctor_id: string;
  scheduled_at: string;
  reason: string | null;
  status: string;
  mode: string;
};

const Doctors = () => {
  const { user, loading } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appts, setAppts] = useState<Appt[]>([]);
  const [myDoctor, setMyDoctor] = useState<Doctor | null>(null);
  const [patientAppts, setPatientAppts] = useState<Appt[]>([]);
  const [booking, setBooking] = useState<{ id: string; date: string; time: string; reason: string; mode: string } | null>(null);

  useEffect(() => {
    (async () => {
      const { data: docs } = await (supabase as unknown as { from: (t: string) => { select: (s: string) => { order: (c: string, o: { ascending: boolean }) => Promise<{ data: Doctor[] | null }> } } })
        .from("doctors_public")
        .select("id, user_id, full_name, specialty, clinic_name, city, years_experience, rating, bio")
        .order("rating", { ascending: false });
      setDoctors((docs as Doctor[]) ?? []);
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, doctor_id, scheduled_at, reason, status, mode")
        .eq("patient_id", user.id)
        .order("scheduled_at", { ascending: true });
      setAppts((data as Appt[]) ?? []);

      const { data: me } = await supabase.from("doctors").select("*").eq("user_id", user.id).maybeSingle();
      setMyDoctor((me as Doctor | null) ?? null);
      if (me) {
        const { data: p } = await supabase
          .from("appointments")
          .select("id, doctor_id, scheduled_at, reason, status, mode")
          .eq("doctor_id", (me as { id: string }).id)
          .order("scheduled_at", { ascending: true });
        setPatientAppts((p as Appt[]) ?? []);
      }
    })();
  }, [user]);

  if (!loading && !user) return <Navigate to="/" replace />;

  const submitBooking = async () => {
    if (!user || !booking) return;
    const iso = new Date(`${booking.date}T${booking.time}`).toISOString();
    const { data, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: user.id,
        doctor_id: booking.id,
        scheduled_at: iso,
        reason: booking.reason,
        mode: booking.mode,
        status: "pending",
      })
      .select()
      .single();
    if (error) return toast.error(error.message);
    setAppts((prev) => [...prev, data as Appt]);
    setBooking(null);
    toast.success("Appointment requested");
  };

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Doctors & Appointments | MediScanix AI</title>
        <meta name="description" content="Browse doctors, book appointments, and manage your care team." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-6 flex items-center gap-3">
          <Stethoscope className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Doctors</h1>
            <p className="text-sm text-muted-foreground">Book appointments and view your care team.</p>
          </div>
        </div>

        {myDoctor && (
          <section className="glass-card p-5 mb-6">
            <h2 className="font-bold text-foreground mb-2">👨‍⚕️ Doctor Portal — {myDoctor.full_name}</h2>
            <p className="text-xs text-muted-foreground mb-3">Appointments booked with you.</p>
            <div className="grid gap-2">
              {patientAppts.length === 0 && <p className="text-sm text-muted-foreground">No appointments yet.</p>}
              {patientAppts.map((a) => (
                <div key={a.id} className="neumorphic-pill flex flex-wrap items-center justify-between gap-2 !cursor-default">
                  <span className="text-sm">{new Date(a.scheduled_at).toLocaleString()} • {a.mode}</span>
                  <span className="text-xs text-muted-foreground">{a.reason || "—"}</span>
                  <span className="text-xs font-semibold">{a.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mb-6">
          <h2 className="font-bold text-foreground mb-3">My Appointments</h2>
          <div className="grid gap-2">
            {appts.length === 0 && <p className="text-sm text-muted-foreground">You have no appointments booked.</p>}
            {appts.map((a) => {
              const doc = doctors.find((d) => d.id === a.doctor_id);
              return (
                <div key={a.id} className="glass-card p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{doc?.full_name || "Doctor"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(a.scheduled_at).toLocaleString()} • {a.mode}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 rounded-full bg-primary/10 text-primary">{a.status}</span>
                </div>
              );
            })}
          </div>
        </section>

        <h2 className="font-bold text-foreground mb-3">Available Doctors</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {doctors.map((d) => (
            <div key={d.id} className="glass-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-foreground">{d.full_name}</p>
                  <p className="text-xs text-primary">{d.specialty}</p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {d.clinic_name} • {d.city}
                  </p>
                </div>
                <span className="text-xs inline-flex items-center gap-1 text-amber-500 font-semibold">
                  <Star className="w-3 h-3 fill-current" /> {d.rating?.toFixed(1) ?? "—"}
                </span>
              </div>
              {d.bio && <p className="text-xs text-muted-foreground mt-2">{d.bio}</p>}
              <button
                onClick={() =>
                  setBooking({
                    id: d.id,
                    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                    time: "10:00",
                    reason: "",
                    mode: "in_person",
                  })
                }
                className="neumorphic-pill mt-3 inline-flex items-center gap-2 text-sm"
              >
                <Calendar className="w-4 h-4" /> Book appointment
              </button>
            </div>
          ))}
        </div>

        {booking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setBooking(null)}>
            <div onClick={(e) => e.stopPropagation()} className="glass-card w-full max-w-md p-6 v6-slide-down">
              <h3 className="font-bold text-foreground mb-3">Book Appointment</h3>
              <div className="grid gap-3">
                <label className="text-xs">
                  Date
                  <input type="date" value={booking.date} onChange={(e) => setBooking({ ...booking, date: e.target.value })} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm" />
                </label>
                <label className="text-xs">
                  Time
                  <input type="time" value={booking.time} onChange={(e) => setBooking({ ...booking, time: e.target.value })} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm" />
                </label>
                <label className="text-xs">
                  Mode
                  <select value={booking.mode} onChange={(e) => setBooking({ ...booking, mode: e.target.value })} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm">
                    <option value="in_person">In-person</option>
                    <option value="video">Video</option>
                    <option value="phone">Phone</option>
                  </select>
                </label>
                <label className="text-xs">
                  Reason
                  <textarea value={booking.reason} onChange={(e) => setBooking({ ...booking, reason: e.target.value })} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm" rows={3} />
                </label>
                <div className="flex gap-2">
                  <button onClick={() => setBooking(null)} className="neumorphic-pill flex-1 text-sm">Cancel</button>
                  <button onClick={submitBooking} className="neumorphic-pill flex-1 text-sm bg-primary/10 text-primary font-semibold">Confirm</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Doctors;
