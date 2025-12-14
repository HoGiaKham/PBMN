export class UserWithAdChannelsDto {
  id: string;
  fullName: string;
  adChannelIds: string[];
}

export class AdChannelWithUsersDto {
  id: string;
  adProviderId: string;
  adProviderName: string;
}
