export function OrbsBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="bg-background motion-safe:animate-bg-fade absolute inset-0 motion-reduce:opacity-100" />

      <div className="bg-primary/30 motion-safe:animate-orb-1 absolute -top-[20%] -left-[10%] h-[500px] w-[500px] rounded-full blur-[100px] will-change-transform motion-reduce:animate-none" />

      <div className="motion-safe:animate-orb-2 absolute top-[40%] -right-[10%] h-[400px] w-[400px] rounded-full bg-purple-500/30 blur-[100px] will-change-transform motion-reduce:animate-none" />

      <div className="motion-safe:animate-orb-3 absolute -bottom-[20%] left-[20%] h-[600px] w-[600px] rounded-full bg-blue-500/30 blur-[100px] will-change-transform motion-reduce:animate-none" />

      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] mask-[linear-gradient(180deg,white,rgba(255,255,255,0))] bg-size-[14px_24px]" />
    </div>
  )
}
