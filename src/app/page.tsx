import { Budget } from "@/components/Budget";
import { Chat } from "@/components/Chat";
import { Footer, Header } from "@/components/Chrome";
import { Contact } from "@/components/Contact";
import { DateCheck } from "@/components/DateCheck";
import { Faq } from "@/components/Faq";
import { Film } from "@/components/Film";
import { Intro } from "@/components/Intro";
import { Invite } from "@/components/Invite";
import { Packages } from "@/components/Packages";
import { Planner } from "@/components/Planner";
import { Reveal } from "@/components/Reveal";
import { Stories } from "@/components/Stories";
import { Tracker } from "@/components/Tracker";
import { Venues } from "@/components/Venues";

export default function Home() {
  return (
    <>
      <Header />
      <main id="isi">
        <Film />
        <Intro />
        <Packages />
        <Venues />
        <Budget />
        <DateCheck />
        <Planner />
        <Stories />
        <Invite />
        <Tracker />
        <Faq />
        <Contact />
      </main>
      <Footer />
      <Chat />
      <Reveal />
    </>
  );
}
