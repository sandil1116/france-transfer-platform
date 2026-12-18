
"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./VehiclePreview.module.css";

type VehicleKind = "car" | "van" | "group";

type Vehicle = {
  kind: VehicleKind;
  title: string;
  capacity: string;
  description: string;
  image: string | null;
};

function getRecommendedVehicle(
  passengers: number
): Vehicle {
  if (passengers <= 4) {
    return {
      kind: "car",
      title: "Private Car",
      capacity: "Recommended for 1–4 passengers",
      description:
        "A comfortable private car for smaller groups.",
      image: "/vehicles/private-car.webp",
    };
  }

  if (passengers <= 7) {
    return {
      kind: "van",
      title: "Private Van",
      capacity: "Recommended for 5–7 passengers",
      description:
        "A spacious private van for families and groups.",
      image: "/vehicles/private-vann.webp",
    };
  }

  return {
    kind: "group",
    title: "Group Transfer",
    capacity: `${passengers} passengers`,
    description:
      "Our team will confirm the appropriate vehicle arrangement for your group.",
    image: null,
  };
}

function VehicleIllustration({
  kind,
}: {
  kind: VehicleKind;
}) {
  if (kind === "group") {
    return (
      <svg
        viewBox="0 0 160 100"
        fill="none"
        role="img"
        aria-label="Group transport illustration"
      >
        <circle
          cx="54"
          cy="35"
          r="13"
          fill="#C6A46C"
        />
        <circle
          cx="106"
          cy="35"
          r="13"
          fill="#C6A46C"
        />
        <circle
          cx="80"
          cy="25"
          r="15"
          fill="#17263C"
        />
        <path
          d="M24 85V73c0-14 11-25 25-25h10c8 0 15 3 20 9"
          stroke="#C6A46C"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M136 85V73c0-14-11-25-25-25h-10c-8 0-15 3-20 9"
          stroke="#C6A46C"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M56 88V67c0-15 11-27 24-27s24 12 24 27v21"
          fill="#17263C"
        />
      </svg>
    );
  }

  const van = kind === "van";

  return (
    <svg
      viewBox="0 0 220 120"
      fill="none"
      role="img"
      aria-label={
        van
          ? "Private van illustration"
          : "Private car illustration"
      }
    >
      <path
        d={
          van
            ? "M19 77V48c0-10 8-18 18-18h117c11 0 19 4 26 13l21 27v20H19V77Z"
            : "M18 81V70c0-7 6-12 13-13l22-5 21-26c4-5 10-8 17-8h45c9 0 15 3 20 9l20 26 24 9c5 2 8 7 8 12v16H18V81Z"
        }
        fill="#24364C"
        stroke="#B99B6B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {van ? (
        <>
          <rect
            x="38"
            y="39"
            width="48"
            height="28"
            rx="4"
            fill="#A5BDCF"
          />
          <rect
            x="92"
            y="39"
            width="46"
            height="28"
            rx="4"
            fill="#A5BDCF"
          />
          <path
            d="M145 39h10c7 0 12 3 17 10l12 18h-39V39Z"
            fill="#A5BDCF"
          />
          <path
            d="M90 34v53"
            stroke="#B99B6B"
            strokeWidth="2"
          />
        </>
      ) : (
        <>
          <path
            d="M81 29h52c5 0 9 2 12 6l15 20H60l16-20c2-4 3-6 5-6Z"
            fill="#A5BDCF"
          />
          <path
            d="M111 29v26"
            stroke="#24364C"
            strokeWidth="3"
          />
        </>
      )}

      <rect
        x="28"
        y="76"
        width="165"
        height="5"
        rx="2"
        fill="#C7A56B"
      />

      <circle
        cx="62"
        cy="90"
        r="18"
        fill="#111B29"
        stroke="#BCC5CB"
        strokeWidth="5"
      />

      <circle
        cx="62"
        cy="90"
        r="7"
        fill="#8496A5"
      />

      <circle
        cx="169"
        cy="90"
        r="18"
        fill="#111B29"
        stroke="#BCC5CB"
        strokeWidth="5"
      />

      <circle
        cx="169"
        cy="90"
        r="7"
        fill="#8496A5"
      />
    </svg>
  );
}

export default function VehiclePreview({
  passengers,
}: {
  passengers: number;
}) {
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  if (
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 24
  ) {
    return null;
  }

  const vehicle = getRecommendedVehicle(passengers);

  const showPhoto =
    vehicle.image !== null &&
    failedImage !== vehicle.image;

  return (
    <section
      className={styles.preview}
      aria-label="Recommended transfer vehicle"
      aria-live="polite"
    >
      <div className={styles.media}>
        {showPhoto && vehicle.image ? (
          <Image
            key={vehicle.image}
            src={vehicle.image}
            alt={`${vehicle.title} transfer vehicle`}
            fill
            sizes="(max-width: 480px) 110px, 160px"
            className={styles.photo}
            onError={() =>
              setFailedImage(vehicle.image)
            }
          />
        ) : (
          <div className={styles.illustration}>
            <VehicleIllustration kind={vehicle.kind} />
          </div>
        )}
      </div>

      <div className={styles.content}>
        <p className={styles.eyebrow}>
          RECOMMENDED VEHICLE
        </p>

        <h3 className={styles.title}>
          {vehicle.title}
        </h3>

        <p className={styles.capacity}>
          {vehicle.capacity}
        </p>

        <p className={styles.description}>
          {vehicle.description}
        </p>
      </div>

      <p className={styles.disclaimer}>
        Vehicle type is indicative. Final allocation
        depends on availability, luggage and child seats.
      </p>
    </section>
  );
}
