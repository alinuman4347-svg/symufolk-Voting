import { Backdrop } from "@/components/Backdrop";
import { DemoBanner } from "@/components/DemoBanner";
import { Logo } from "@/components/Logo";
import { SignOutButton } from "@/components/SignOutButton";

export default function VoteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DemoBanner />
      <Backdrop />
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo className="h-6 w-auto sm:h-7" />
        <SignOutButton />
      </header>
      {children}
    </>
  );
}
