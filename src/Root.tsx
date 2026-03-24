import React from "react";
import { Composition } from "remotion";
import { KineticTypography } from "./KineticTypography";
import { StartupGrowth } from "./StartupGrowth";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="KineticTypography"
        component={KineticTypography}
        durationInFrames={210}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
      <Composition
        id="StartupGrowth"
        component={StartupGrowth}
        durationInFrames={420}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
