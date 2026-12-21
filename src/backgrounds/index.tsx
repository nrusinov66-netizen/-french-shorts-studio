import React from "react";
import type { BackgroundName } from "../types";
import type { BgProps } from "./shared";
import { BedroomBack, BedroomFront } from "./bedroom";
import { HallwayBack, HallwayFront } from "./hallway";
import { StreetBack } from "./street";
import { ElevatorCabBack, ElevatorPanelBack, PlaqueBack, PhoneMsgBack } from "./ascenseur";
import { BuildingNightBack, StairwellBack, DoorCloseBack, PhoneScreenBack, BedroomWideBack } from "./voisin";
import { LivingRoomBack, DrawingBack, CalendarBack } from "./famille";
import { GamerRoomBack } from "./odette";
import { SalonOdetteBack, PalierDecoBack, HallBoitesBack, BoulangerieJourBack } from "./odette_set";
import { EcgHookBack, FunchalOceanBack, QuaiNuitBack, DortoirVideBack, HopitalAbstraitBack, VestiaireVideBack, TerrainAubeBack, TunnelStadeBack, StadeEuroBack, Tableau900Back, EntrainementNuitBack, BoucleCoeurBack } from "./coeur";
import { BakeryInsideBack, BakeryInsideFront, BakeryOutsideBack } from "./bakery";

type Layers = { Back: React.FC<BgProps>; Front?: React.FC<BgProps> };

export const BACKGROUND_LAYERS: Record<BackgroundName, Layers> = {
  bedroom_night: { Back: BedroomBack, Front: BedroomFront },
  hallway: { Back: HallwayBack, Front: HallwayFront },
  street_night: { Back: StreetBack },
  bakery_outside: { Back: BakeryOutsideBack },
  bakery_inside: { Back: BakeryInsideBack, Front: BakeryInsideFront },
  building_night: { Back: BuildingNightBack },
  stairwell: { Back: StairwellBack },
  door_close: { Back: DoorCloseBack },
  phone_screen: { Back: PhoneScreenBack },
  bedroom_wide: { Back: BedroomWideBack },
  living_room: { Back: LivingRoomBack },
  drawing: { Back: DrawingBack },
  calendar: { Back: CalendarBack },
  gamer_room: { Back: GamerRoomBack },
  salon_odette: { Back: SalonOdetteBack },
  palier_deco: { Back: PalierDecoBack },
  hall_boites: { Back: HallBoitesBack },
  boulangerie_jour: { Back: BoulangerieJourBack },
  ecg_hook: { Back: EcgHookBack },
  funchal_ocean: { Back: FunchalOceanBack },
  quai_nuit: { Back: QuaiNuitBack },
  dortoir_vide: { Back: DortoirVideBack },
  hopital_abstrait: { Back: HopitalAbstraitBack },
  vestiaire_vide: { Back: VestiaireVideBack },
  terrain_aube: { Back: TerrainAubeBack },
  tunnel_stade: { Back: TunnelStadeBack },
  stade_euro: { Back: StadeEuroBack },
  tableau_900: { Back: Tableau900Back },
  entrainement_nuit: { Back: EntrainementNuitBack },
  boucle_coeur: { Back: BoucleCoeurBack },
  elevator_cab: { Back: ElevatorCabBack },
  elevator_panel: { Back: ElevatorPanelBack },
  plaque: { Back: PlaqueBack },
  phone_msg: { Back: PhoneMsgBack },
};
