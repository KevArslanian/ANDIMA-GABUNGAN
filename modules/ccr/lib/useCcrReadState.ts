"use client";

import { useCallback, useEffect, useState } from "react";
import { parseReadIds, pruneReadIds, READ_KEY_PREFIX } from "@/modules/ccr/lib/notificationReadState";

type ReadState = { key: string | null; ids: string[] };

/**
 * Status dibaca notifikasi CCR per akun (localStorage `ccr-notif-read:<userKey>`).
 * Tanpa userKey, atau bila localStorage tidak bisa dipakai, status hanya disimpan di memori.
 */
export function useCcrReadState(userKey: string | null, currentIds: string[]) {
  const [state, setState] = useState<ReadState>({ key: null, ids: [] });
  const currentKey = currentIds.join("\n");

  // Muat status tersimpan saat akun diketahui (localStorage hanya ada di browser).
  useEffect(() => {
    if (!userKey) return;
    let stored: string[] = [];
    try {
      stored = parseReadIds(window.localStorage.getItem(`${READ_KEY_PREFIX}${userKey}`));
    } catch {
      // localStorage tidak tersedia: tetap jalan dengan status di memori.
    }
    setState({ key: userKey, ids: stored });
  }, [userKey]);

  // Simpan setiap perubahan. Saat daftar notifikasi belum dimuat, jangan pangkas supaya status lama tidak hilang.
  useEffect(() => {
    if (!state.key) return;
    const current = currentKey ? currentKey.split("\n") : [];
    const toStore = current.length ? pruneReadIds(state.ids, current) : state.ids;
    try {
      window.localStorage.setItem(`${READ_KEY_PREFIX}${state.key}`, JSON.stringify(toStore));
    } catch {
      // Abaikan: status tetap berlaku di memori.
    }
  }, [state, currentKey]);

  const markRead = useCallback((id: string) => {
    setState((previous) => (previous.ids.includes(id) ? previous : { ...previous, ids: [...previous.ids, id] }));
  }, []);

  const markAllRead = useCallback(() => {
    const ids = currentKey ? currentKey.split("\n") : [];
    setState((previous) => ({ ...previous, ids: [...new Set([...previous.ids, ...ids])] }));
  }, [currentKey]);

  const readIds = state.key === userKey || !userKey ? state.ids : [];
  return { readIds, markRead, markAllRead };
}
