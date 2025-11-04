export class UserWithAdChannelsDto {
  id: number;
  fullName: string;
  adChannelIds: number[];
}

export class AdChannelWithUsersDto {
  id: number;
  adProviderId: string;
  adProviderName: string;
}
