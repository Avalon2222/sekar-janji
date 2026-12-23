"use client";

import { useEffect, useState } from "react";
import { todayIso } from "./dates";

/**
 * Tanggal hari ini (WITA). Kosong saat halaman dirender di server, lalu terisi di browser,
 * supaya halaman statis tidak membawa tanggal saat situs dibangun.
 */
export function useToday(): string {
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(todayIso());
  }, []);
  return today;
}
