"use client";

import type { SimRef } from "@/content/types";
import { CpuSim } from "./CpuSim";
import { ForkSim } from "./ForkSim";
import { MemSim } from "./MemSim";
import { DiskSim } from "./DiskSim";
import { FileSim } from "./FileSim";
import { ThreadSim } from "./ThreadSim";
import { IoSim } from "./IoSim";


export function Sim({ sim, embedded }: { sim: SimRef; embedded?: boolean }) {
  switch (sim.id) {
    case "cpu": return <CpuSim preset={sim.preset} embedded={embedded} />;
    case "fork": return <ForkSim tab={sim.tab} embedded={embedded} />;
    case "memori": return <MemSim tab={sim.tab} embedded={embedded} />;
    case "disk": return <DiskSim tab={sim.tab} embedded={embedded} />;
    case "thread": return <ThreadSim tab={sim.tab} embedded={embedded} />;
    case "io": return <IoSim embedded={embedded} />;
    case "berkas": return <FileSim embedded={embedded} />;
  }
}
