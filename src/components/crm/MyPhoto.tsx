import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { myPhoto } from "@/lib/employees.functions";
import { useSession } from "@/lib/session";

export function MyPhoto({ name, className = "h-16 w-16 text-2xl" }: { name: string; className?: string }) {
  const session = useSession();
  const fn = useServerFn(myPhoto);
  const q = useQuery({ queryKey: ["my-photo", session?.employee_id], queryFn: () => fn({ data: { token: session?.token ?? "" } }), enabled: !!session?.token, staleTime: 30 * 60 * 1000 });
  return q.data?.url
    ? <img src={q.data.url} alt={name} className={`${className} shrink-0 rounded-full object-cover`} />
    : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-accent font-extrabold text-accent-foreground`}>{name?.[0] ?? "S"}</span>;
}
