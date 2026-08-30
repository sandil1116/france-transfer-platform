import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MapsService {
  constructor(private readonly configService: ConfigService) {}

  async getDrivingDistance(
    origin: string,
    destination: string,
  ): Promise<number> {
    const apiKey =
      this.configService.get<string>('GOOGLE_MAPS_API_KEY');

    if (!apiKey) {
      throw new InternalServerErrorException(
        'Google Maps API key is not configured',
      );
    }

    const response = await fetch(
      'https://routes.googleapis.com/directions/v2:computeRoutes',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'routes.distanceMeters',
        },
        body: JSON.stringify({
          origin: {
            address: origin,
          },
          destination: {
            address: destination,
          },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
        }),
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();

      console.error(
        'Google Routes API error:',
        response.status,
        errorBody,
      );

      throw new BadGatewayException(
        'Unable to calculate route distance',
      );
    }

    const data = (await response.json()) as {
      routes?: Array<{
        distanceMeters?: number;
      }>;
    };

    const distanceMeters = data.routes?.[0]?.distanceMeters;

    if (
      distanceMeters === undefined ||
      distanceMeters === null
    ) {
      throw new BadGatewayException(
        'No driving route found between pickup and destination',
      );
    }

    // Convert metres → kilometres
    return Number((distanceMeters / 1000).toFixed(2));
  }
}