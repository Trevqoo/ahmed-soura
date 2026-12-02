"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface AvailabilitySlot {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // e.g. "18:30"
  endTime: string; // e.g. "20:00"
  disciplineId: string;
  disciplineTitle: string;
  level: string; // e.g. "Tous niveaux", "Débutant", "Intermédiaire / Avancé"
  location: string;
  maxCapacity: number;
  bookedCount: number;
  isOpen: boolean;
}

export interface Booking {
  id: string; // e.g. "AS-829143"
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  discipline: string;
  date: string;
  timeSlot: string;
  level: string;
  participants: number;
  totalPrice?: string;
  paymentStatus?: string;
  status: "pending" | "confirmed" | "cancelled";
  notes?: string;
  createdAt: string;
  slotId?: string;
}

export interface DanceDiscipline {
  id: string;
  title: string;
  category: string;
  duration: string;
  price: string;
  level: string;
  desc: string;
}

interface BookingContextType {
  slots: AvailabilitySlot[];
  bookings: Booking[];
  disciplines: DanceDiscipline[];
  addSlot: (slot: Omit<AvailabilitySlot, "id" | "bookedCount">) => void;
  updateSlot: (id: string, updates: Partial<AvailabilitySlot>) => void;
  deleteSlot: (id: string) => void;
  createBooking: (booking: Omit<Booking, "id" | "createdAt" | "status"> & { id?: string; status?: "pending" | "confirmed" | "cancelled"; slotId?: string }) => string;
  updateBookingStatus: (id: string, status: "pending" | "confirmed" | "cancelled") => void;
  deleteBooking: (id: string) => void;
  addDiscipline: (discipline: Omit<DanceDiscipline, "id">) => void;
  updateDiscipline: (id: string, updates: Partial<DanceDiscipline>) => void;
  deleteDiscipline: (id: string) => void;
  getSlotsByDate: (date: string) => AvailabilitySlot[];
  refreshServerBookings: () => Promise<void>;
  refreshServerSlots: () => Promise<void>;
  refreshServerDisciplines: () => Promise<void>;
}

const defaultDisciplines: DanceDiscipline[] = [
  {
    id: "danse-afro-contemporaine",
    title: "Danse Afro-Contemporaine",
    category: "Spécialité & Signature",
    duration: "90 min",
    price: "25 €",
    level: "Tous niveaux",
    desc: "La signature d'Ahmed Soura : synthèse organique des rythmes ouest-africains et de l'abstraction contemporaine.",
  },
  {
    id: "corps-energie",
    title: "Masterclass Intensive « Le Corps Énergie »",
    category: "Pédagogie Avancée",
    duration: "180 min",
    price: "45 €",
    level: "Intermédiaire / Professionnel",
    desc: "Approche physique et respiratoire pour libérer la puissance du geste scénique.",
  },
  {
    id: "danses-traditionnelles",
    title: "Danses traditionnelles du Burkina Faso",
    category: "Tradition & Racines",
    duration: "120 min",
    price: "30 €",
    level: "Tous niveaux",
    desc: "Immersion dans les pas, chants et polyrythmies des terroirs burkinabè avec percussionnistes live.",
  },
  {
    id: "coaching-particulier",
    title: "Cours privés & Accompagnement sur-mesure",
    category: "Individuel",
    duration: "60 à 90 min",
    price: "70 €",
    level: "Sur-mesure",
    desc: "Séance personnalisée axée sur la technique corporelle, la posture et la préparation à la scène.",
  },
  {
    id: "ateliers-collectifs",
    title: "Ateliers collectifs réguliers",
    category: "Collectif",
    duration: "90 min",
    price: "22 €",
    level: "Intermédiaire / Avancé",
    desc: "Pratique hebdomadaire en studio mêlant écoute du groupe et libération des énergies corporelles.",
  },
];

// Initial calendar slots (empty when no upcoming sessions are scheduled)
const defaultSlots: AvailabilitySlot[] = [];

// Pre-populated bookings (empty by default)
const defaultBookings: Booking[] = [];

const STORAGE_RESET_KEY = "as_schedule_cleared_2026_11";

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [slots, setSlots] = useState<AvailabilitySlot[]>(defaultSlots);
  const [bookings, setBookings] = useState<Booking[]>(defaultBookings);
  const [disciplines, setDisciplines] = useState<DanceDiscipline[]>(defaultDisciplines);

  const refreshServerBookings = async () => {
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.bookings)) {
          setBookings(data.bookings);
          try {
            localStorage.setItem("as_bookings_data", JSON.stringify(data.bookings));
          } catch (e) {}
        }
      }
    } catch (e) {
      console.warn("[BOOKING CONTEXT SERVER SYNC ERROR]", e);
    }
  };

  // Load from localStorage on mount + sync with backend API
  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_RESET_KEY)) {
        localStorage.removeItem("as_slots_data");
        localStorage.removeItem("as_bookings_data");
        localStorage.setItem(STORAGE_RESET_KEY, "1");
      } else {
        const savedSlots = localStorage.getItem("as_slots_data");
        if (savedSlots) setSlots(JSON.parse(savedSlots));

        const savedBookings = localStorage.getItem("as_bookings_data");
        if (savedBookings) setBookings(JSON.parse(savedBookings));
      }

      const savedDisciplines = localStorage.getItem("as_disciplines_data");
      if (savedDisciplines) setDisciplines(JSON.parse(savedDisciplines));
    } catch (e) {
      console.warn("Could not parse saved booking data:", e);
    }

    refreshServerBookings();
    refreshServerSlots();
    refreshServerDisciplines();
  }, []);

  const refreshServerSlots = async () => {
    try {
      const res = await fetch("/api/slots", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.slots)) {
          setSlots(data.slots);
          try {
            localStorage.setItem("as_slots_data", JSON.stringify(data.slots));
          } catch (e) {}
        }
      }
    } catch (e) {
      console.warn("[SLOTS SERVER SYNC ERROR]", e);
    }
  };

  const refreshServerDisciplines = async () => {
    try {
      const res = await fetch("/api/disciplines");
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.disciplines) && data.disciplines.length > 0) {
          setDisciplines(data.disciplines);
          try {
            localStorage.setItem("as_disciplines_data", JSON.stringify(data.disciplines));
          } catch (e) {}
        }
      }
    } catch (e) {
      console.warn("[DISCIPLINES SERVER SYNC ERROR]", e);
    }
  };


  // Save to localStorage whenever state changes
  const persistSlots = (newSlots: AvailabilitySlot[]) => {
    setSlots(newSlots);
    try {
      localStorage.setItem("as_slots_data", JSON.stringify(newSlots));
    } catch (e) {}
    fetch("/api/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slots: newSlots }),
    }).catch((err) => console.warn("[SLOTS SERVER PERSIST ERROR]", err));
  };

  const persistBookings = (newBookings: Booking[]) => {
    setBookings(newBookings);
    try {
      localStorage.setItem("as_bookings_data", JSON.stringify(newBookings));
    } catch (e) {}
  };

  const persistDisciplines = (newDisciplines: DanceDiscipline[]) => {
    setDisciplines(newDisciplines);
    try {
      localStorage.setItem("as_disciplines_data", JSON.stringify(newDisciplines));
    } catch (e) {}
    fetch("/api/disciplines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disciplines: newDisciplines }),
    }).catch((err) => console.warn("[DISCIPLINES SERVER PERSIST ERROR]", err));
  };

  const addSlot = (slot: Omit<AvailabilitySlot, "id" | "bookedCount">) => {
    const newSlot: AvailabilitySlot = {
      ...slot,
      id: "slot-" + Date.now(),
      bookedCount: 0,
    };
    persistSlots([...slots, newSlot]);
  };

  const updateSlot = (id: string, updates: Partial<AvailabilitySlot>) => {
    persistSlots(slots.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const deleteSlot = (id: string) => {
    persistSlots(slots.filter((s) => s.id !== id));
  };

  const createBooking = (bookingData: Omit<Booking, "id" | "createdAt" | "status"> & { id?: string; status?: "pending" | "confirmed" | "cancelled"; slotId?: string }) => {
    const generatedId = bookingData.id || ("AS-" + Math.floor(100000 + Math.random() * 900000));
    const newBooking: Booking = {
      ...bookingData,
      id: generatedId,
      status: bookingData.status || "confirmed",
      totalPrice: bookingData.totalPrice || (bookingData.participants > 1 ? `${bookingData.participants * 25} €` : "25 €"),
      paymentStatus: bookingData.paymentStatus || "Règlement sur place au studio (Espèces / Carte)",
      createdAt: new Date().toISOString(),
    };
    persistBookings([newBooking, ...bookings]);

    // Update slot booked count if slotId provided or matching slot found
    let matchingSlot: AvailabilitySlot | undefined;
    if (bookingData.slotId) {
      matchingSlot = slots.find((s) => s.id === bookingData.slotId);
    }
    if (!matchingSlot) {
      matchingSlot = slots.find(
        (s) =>
          s.date === bookingData.date &&
          (s.disciplineTitle === bookingData.discipline ||
            (bookingData.timeSlot && bookingData.timeSlot.includes(s.startTime)))
      );
    }

    if (matchingSlot) {
      const numParticipants = Number(bookingData.participants) || 1;
      const updatedCount = Math.min(matchingSlot.maxCapacity, matchingSlot.bookedCount + numParticipants);
      updateSlot(matchingSlot.id, {
        bookedCount: updatedCount,
      });
    }

    return generatedId;
  };

  const deleteBooking = (id: string) => {
    const target = bookings.find((b) => b.id === id);
    if (target && target.status !== "cancelled") {
      const matchingSlot = slots.find(
        (s) =>
          s.date === target.date &&
          (s.disciplineTitle === target.discipline ||
            (target.timeSlot && target.timeSlot.includes(s.startTime)))
      );
      if (matchingSlot) {
        updateSlot(matchingSlot.id, {
          bookedCount: Math.max(0, matchingSlot.bookedCount - target.participants),
        });
      }
    }
    persistBookings(bookings.filter((b) => b.id !== id));
    fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", bookingId: id }),
    }).catch((err) => console.warn("[BOOKING DELETE SERVER SYNC ERROR]", err));
  };

  const updateBookingStatus = (id: string, status: "pending" | "confirmed" | "cancelled") => {
    const updated = bookings.map((b) => (b.id === id ? { ...b, status } : b));
    persistBookings(updated);
    fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_status", bookingId: id, status }),
    }).catch((err) => console.warn("[BOOKING STATUS SERVER SYNC ERROR]", err));
  };

  const addDiscipline = (disc: Omit<DanceDiscipline, "id">) => {
    const newDisc: DanceDiscipline = {
      ...disc,
      id: "disc-" + Date.now(),
    };
    persistDisciplines([...disciplines, newDisc]);
  };

  const updateDiscipline = (id: string, updates: Partial<DanceDiscipline>) => {
    const updatedDisciplines = disciplines.map((d) => (d.id === id ? { ...d, ...updates } : d));
    persistDisciplines(updatedDisciplines);

    // If title was updated, also update any slot referencing this discipline
    if (updates.title) {
      persistSlots(
        slots.map((s) => (s.disciplineId === id ? { ...s, disciplineTitle: updates.title! } : s))
      );
    }
  };

  const deleteDiscipline = (id: string) => {
    persistDisciplines(disciplines.filter((d) => d.id !== id));
  };

  const getSlotsByDate = (date: string) => {
    return slots.filter((s) => s.date === date && s.isOpen);
  };

  return (
    <BookingContext.Provider
      value={{
        slots,
        bookings,
        disciplines,
        addSlot,
        updateSlot,
        deleteSlot,
        createBooking,
        updateBookingStatus,
        deleteBooking,
        addDiscipline,
        updateDiscipline,
        deleteDiscipline,
        getSlotsByDate,
        refreshServerBookings,
        refreshServerSlots,
        refreshServerDisciplines,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = (): BookingContextType => {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return context;
};
