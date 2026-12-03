export type GuideTourStepId = 'welcome' | 'stories' | 'write_story' | 'meet_online' | 'more_features';

export type GuideTourImage = {
  src: string;
  width: number;
  height: number;
};

export type GuideTourStep = {
  id: GuideTourStepId;
  image: GuideTourImage;
  mobileImage?: GuideTourImage;
};
