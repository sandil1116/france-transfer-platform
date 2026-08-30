import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MapsService {
  constructor(private readonly configService: ConfigService) {}

  async getDrivingRoute(
    origin: string,
    destination: string,
  ): Promise<{
    distanceKm: number;
    durationMinutes: number;
  }> {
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
          'X-Goog-FieldMask':
            'routes.distanceMeters,routes.duration',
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
        'Unable to calculate driving route',
      );
    }

    const data = (await response.json()) as {
      routes?: Array<{
        distanceMeters?: number;
        duration?: string;
      }>;
    };

    const route = data.routes?.[0];

    if (
      !route ||
      route.distanceMeters === undefined ||
      !route.duration
    ) {
      throw new BadGatewayException(
        'No driving route found between pickup and destination',
      );
    }

    // Convert metres → kilometres
    const distanceKm = Number(
      (route.distanceMeters / 1000).toFixed(2),
    );

    // Google duration is returned in seconds, e.g. "1845s"
    const durationSeconds = Number(
      route.duration.replace('s', ''),
    );

    if (Number.isNaN(durationSeconds)) {
      throw new BadGatewayException(
        'Invalid route duration returned by Google Maps',
      );
    }

    const durationMinutes = Math.ceil(
      durationSeconds / 60,
    );

    return {
      distanceKm,
      durationMinutes,
    };
  }
}