import { lazy } from "react";

export const ClientComponentHeavy = lazy(
  () => import("@/modules/ClientComponentHeavy"),
);
export const ClientComponentLight = lazy(
  () => import("@/modules/ClientComponentLight"),
);
export const ServerComponentHeavy = lazy(
  () => import("@/modules/ServerComponentHeavy"),
);
export const ServerComponentLight = lazy(
  () => import("@/modules/ServerComponentLight"),
);
