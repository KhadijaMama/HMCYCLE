"use client";

import { useMemo, useState } from "react";
import { useCommerce } from "@/commerce/store";
import { ROLE_LABEL, type Tone } from "@/commerce/labels";
import type { ActivityLog } from "@/commerce/types";
import { Badge, Button, Card, PageHeader, SearchInput, Select, Table, Td, Th, formatDate } from "@/admin/ui";

const PAGE = 200;

const ROLE_BADGE: Record<ActivityLog["role"], { label: string; tone: Tone }> = {
  SUPER_ADMIN: { label: ROLE_LABEL.SUPER_ADMIN, tone: "lime" },
  ADMIN: { label: ROLE_LABEL.ADMIN, tone: "gray" },
  CUSTOMER: { label: "Customer", tone: "blue" },
  SYSTEM: { label: "System", tone: "violet" },
};

export default function ActivityPage() {
  const state = useCommerce();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [entity, setEntity] = useState("");
  const [user, setUser] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const options = useMemo(
    () => ({
      entities: [...new Set(state.activity.map((a) => a.entity))].sort(),
      users: [...new Set(state.activity.map((a) => a.userName))].sort(),
    }),
    [state.activity],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.activity.filter(
      (a) =>
        (!role || a.role === role) &&
        (!entity || a.entity === entity) &&
        (!user || a.userName === user) &&
        (!q || `${a.action} ${a.details} ${a.userName}`.toLowerCase().includes(q)),
    );
  }, [state.activity, query, role, entity, user]);

  const reset = (fn: () => void) => {
    fn();
    setLimit(PAGE);
  };

  return (
    <>
      <PageHeader title="Activity log" subtitle="Who did what and when: sign-ins, sales, stock changes, edits. The newest 500 entries are kept." />

      <Card padded={false}>
        <div className="grid gap-3 border-b border-zinc-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={query} onChange={(v) => reset(() => setQuery(v))} placeholder="Search action or details" />
          <Select value={role} onChange={(e) => reset(() => setRole(e.target.value))} aria-label="Role">
            <option value="">All roles</option>
            {(Object.keys(ROLE_BADGE) as ActivityLog["role"][]).map((r) => (
              <option key={r} value={r}>{ROLE_BADGE[r].label}</option>
            ))}
          </Select>
          <Select value={entity} onChange={(e) => reset(() => setEntity(e.target.value))} aria-label="Area">
            <option value="">All areas</option>
            {options.entities.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </Select>
          <Select value={user} onChange={(e) => reset(() => setUser(e.target.value))} aria-label="User">
            <option value="">All people</option>
            {options.users.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </Select>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>Time</Th>
              <Th>Person</Th>
              <Th>Action</Th>
              <Th>Area</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap text-xs text-zinc-500">{formatDate(a.at, true)}</Td>
                <Td>
                  <p className="font-medium text-zinc-900">{a.userName}</p>
                  <Badge tone={ROLE_BADGE[a.role].tone} className="mt-0.5">{ROLE_BADGE[a.role].label}</Badge>
                </Td>
                <Td className="font-medium text-zinc-800">{a.action}</Td>
                <Td><Badge>{a.entity}</Badge></Td>
                <Td className="max-w-md text-zinc-600">{a.details}</Td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <Td colSpan={5} className="py-10 text-center text-zinc-500">No activity matches these filters</Td>
              </tr>
            )}
          </tbody>
        </Table>

        <div className="flex items-center justify-between gap-3 px-5 py-3 text-xs text-zinc-500">
          <span>
            Showing {Math.min(limit, filtered.length)} of {filtered.length}
          </span>
          {filtered.length > limit && (
            <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
              Show more
            </Button>
          )}
        </div>
      </Card>
    </>
  );
}
