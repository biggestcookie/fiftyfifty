import type { Check, Guest, Item } from "~/types/check";

export interface GuestItemShare {
  item: Item;
  share: number;
}

export interface GuestBreakdownRow {
  guest: Guest;
  displayName: string;
  total: number;
  items: GuestItemShare[];
  taxTipShare: number;
  itemCount: number;
}

export function computeGuestBreakdowns(check: Check): GuestBreakdownRow[] {
  const { guests, items, totals } = check;

  return guests.map((guest, index) => {
    const guestItems: GuestItemShare[] = [];
    let rawTotal = 0;

    for (const item of items) {
      if (!item.guestIds.includes(guest.id)) continue;
      const share = item.amount / item.guestIds.length;
      guestItems.push({ item, share });
      rawTotal += share;
    }

    const total = totals[guest.id] ?? 0;
    const feesShare = total - rawTotal;

    return {
      guest,
      displayName: guestDisplayName(guest, index),
      total,
      items: guestItems,
      taxTipShare: feesShare,
      itemCount: guestItems.length,
    };
  });
}
