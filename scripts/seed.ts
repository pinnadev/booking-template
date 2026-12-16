/**
 * Loads the demo data from the brief: the Chartrons apartment, reservation R-101,
 * the extras catalogue and the first admin account.
 *
 * Usage: npm run db:seed (reads .env when present, else the environment). Safe to run again: it clears the tables first.
 * Prices, partners and neighbourhood addresses are demo values to replace.
 */
import "./load-env";
import { randomBytes } from "node:crypto";
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/libsql";
import type { Guidebook } from "../src/domain/guidebook";
import { parisDateTime } from "../src/lib/time";
import { DEFAULT_DATABASE_URL, ensureDatabaseFolder } from "../src/server/db/local-file";
import * as schema from "../src/server/db/schema";

const db = drizzle(
  createClient({
    url: ensureDatabaseFolder(process.env.DATABASE_URL || DEFAULT_DATABASE_URL),
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  }),
  { schema },
);

const t = (fr: string, en: string) => ({ fr, en });

const guidebook: Guidebook = {
  welcome: t(
    "Bienvenue aux Chartrons ! Tout ce qu’il faut pour votre séjour est ici.",
    "Welcome to Chartrons! Everything you need for your stay is here.",
  ),
  photos: [],
  arrival: {
    steps: [
      { text: t("Rejoignez le 12 rue Notre-Dame.", "Go to 12 rue Notre-Dame.") },
      {
        text: t(
          "Ouvrez la porte cochère avec le digicode, à droite de la porte.",
          "Open the carriage door with the keypad on its right.",
        ),
      },
      {
        text: t(
          "Traversez la cour, escalier B, 2e étage, porte de droite.",
          "Cross the courtyard, staircase B, 2nd floor, door on the right.",
        ),
      },
      { text: t("Les clés sont dans la boîte à clés, même code.", "The keys are in the key box, same code.") },
    ],
    routes: [
      {
        from: t("Gare Saint-Jean", "Saint-Jean station"),
        directions: t(
          "Tram C direction Les Aubiers, arrêt Paul Doumer, puis 5 min à pied.",
          "Tram C towards Les Aubiers, stop Paul Doumer, then a 5-minute walk.",
        ),
        duration: t("25 min", "25 min"),
      },
      {
        from: t("Aéroport de Mérignac", "Mérignac airport"),
        directions: t("Tram A jusqu’à Quinconces, puis tram C.", "Tram A to Quinconces, then tram C."),
        duration: t("45 min", "45 min"),
      },
    ],
    parking: t(
      "Rue en zone payante. Parking public couvert à 4 min à pied.",
      "Paid street parking. Covered public car park a 4-minute walk away.",
    ),
  },
  equipment: [
    {
      name: t("Machine à café", "Coffee machine"),
      instructions: t(
        "Remplissez le réservoir, insérez une capsule, appuyez sur la tasse.",
        "Fill the tank, insert a capsule, press the cup button.",
      ),
    },
    {
      name: t("Chauffage", "Heating"),
      instructions: t(
        "Thermostat dans l’entrée, tournez vers la droite pour augmenter.",
        "Thermostat in the hallway, turn right to increase.",
      ),
    },
  ],
  warnings: [
    t(
      "Le four ne fonctionne pas en même temps que le lave-linge.",
      "The oven and the washing machine cannot run at the same time.",
    ),
  ],
  rules: { pets: false, smoking: false, parties: false, quietHours: { from: "22:00", to: "08:00" } },
  checkoutChecklist: [
    t("Vaisselle lavée et rangée", "Dishes washed and put away"),
    t("Poubelles descendues dans la cour", "Bins taken down to the courtyard"),
    t("Fenêtres fermées, chauffage sur 17 °C", "Windows closed, heating set to 17 °C"),
    t("Lumières et appareils éteints", "Lights and appliances off"),
    t("Clés déposées dans la boîte à clés", "Keys left in the key box"),
    t("Porte bien claquée derrière vous", "Door firmly closed behind you"),
  ],
  places: [
    {
      category: "eat",
      name: "Halle des Chartrons",
      description: t("Marché couvert.", "Covered market."),
      address: "Place du Marché des Chartrons",
      walkMinutes: 3,
    },
    {
      category: "see",
      name: "La Cité du Vin",
      description: t("Musée du vin et belvédère.", "Wine museum and rooftop view."),
      address: "Esplanade de Pontac",
      walkMinutes: 20,
    },
    {
      category: "see",
      name: "Jardin Public",
      description: t("Grand parc à l’anglaise.", "Large English-style park."),
      address: "Cours de Verdun",
      walkMinutes: 10,
    },
  ],
  contacts: {
    conciergePhone: "",
    conciergeEmail: "",
    openingHours: t("Tous les jours, 8:00 – 21:00", "Every day, 8:00 to 21:00"),
  },
};

async function main() {
  await db.delete(schema.orderLines);
  await db.delete(schema.orders);
  await db.delete(schema.extras);
  await db.delete(schema.reservations);
  await db.delete(schema.properties);
  await db.delete(schema.providers);

  const [property] = await db
    .insert(schema.properties)
    .values({
      slug: "appartement-chartrons",
      name: "Appartement Chartrons",
      address: "12 rue Notre-Dame, 33000 Bordeaux",
      doorCode: "4821",
      wifiNetwork: "GuestAdam-Chartrons",
      wifiPassword: "chartrons2026",
      guidebook,
    })
    .returning();

  const providers = await db
    .insert(schema.providers)
    .values([
      { name: "Partenaire VTC", role: "transport" },
      { name: "Partenaire vélos", role: "bikes" },
      { name: "Traiteur partenaire", role: "catering" },
      { name: "Boulangerie partenaire", role: "bakery" },
      { name: "Ménage", role: "cleaning" },
    ])
    .returning();
  const provider = (role: schema.Provider["role"]) => providers.find((p) => p.role === role)?.id;

  const option = (id: string, fr: string, en: string, priceCents: number) => ({ id, name: t(fr, en), priceCents });
  await db.insert(schema.extras).values([
    {
      propertyId: property.id,
      slug: "early-check-in",
      kind: "earlyCheckIn",
      position: 1,
      providerId: provider("cleaning"),
      name: t("Arrivée anticipée", "Early check-in"),
      description: t("Entrez dès 13:00 au lieu de 16:00.", "Get in from 13:00 instead of 16:00."),
      pricing: { mode: "flat", priceCents: 3000 },
      deadline: { type: "dayBefore", anchor: "arrival", daysBefore: 1, time: "12:00" },
    },
    {
      propertyId: property.id,
      slug: "late-check-out",
      kind: "lateCheckOut",
      position: 2,
      providerId: provider("cleaning"),
      name: t("Départ tardif", "Late check-out"),
      description: t("Partez à 14:00 au lieu de 11:00.", "Leave at 14:00 instead of 11:00."),
      pricing: { mode: "flat", priceCents: 3000 },
      deadline: { type: "dayBefore", anchor: "departure", daysBefore: 1, time: "18:00" },
    },
    {
      propertyId: property.id,
      slug: "breakfast",
      kind: "breakfast",
      position: 3,
      providerId: provider("bakery"),
      name: t("Panier petit-déjeuner", "Breakfast basket"),
      description: t(
        "Composez votre panier, livré entre 8:00 et 9:00.",
        "Build your basket, delivered between 8:00 and 9:00.",
      ),
      pricing: {
        mode: "items",
        options: [
          option("croissant", "Croissant", "Croissant", 150),
          option("pain-au-chocolat", "Pain au chocolat", "Pain au chocolat", 160),
          option("baguette", "Baguette tradition", "Baguette", 140),
          option("orange-juice", "Jus d’orange pressé, 25 cl", "Fresh orange juice, 25 cl", 400),
          option("yogurts", "Yaourts fermiers × 2", "Farm yogurts × 2", 320),
          option("jam", "Confiture artisanale", "Homemade jam", 550),
        ],
      },
      deadline: { type: "dayBefore", anchor: "service", daysBefore: 1, time: "18:00" },
    },
    {
      propertyId: property.id,
      slug: "transfer",
      kind: "transfer",
      position: 4,
      providerId: provider("transport"),
      name: t("Transfert VTC", "Private driver"),
      description: t(
        "Vers ou depuis la gare ou l’aéroport, aller-retour possible.",
        "To or from the station or the airport, return trip available.",
      ),
      pricing: {
        mode: "route",
        options: [
          option("station", "Gare Saint-Jean", "Saint-Jean station", 3500),
          option("airport", "Aéroport de Mérignac", "Mérignac airport", 4500),
        ],
      },
      deadline: { type: "hoursBefore", anchor: "service", hours: 12 },
    },
    {
      propertyId: property.id,
      slug: "bike-rental",
      kind: "bikeRental",
      position: 5,
      providerId: provider("bikes"),
      name: t("Location de vélos", "Bike rental"),
      description: t("Avec notre partenaire, à la journée.", "With our partner, by the day."),
      pricing: { mode: "perUnitPerDay", priceCents: 1500 },
      deadline: { type: "dayBefore", anchor: "service", daysBefore: 1, time: "18:00" },
    },
    {
      propertyId: property.id,
      slug: "dinner",
      kind: "dinner",
      position: 6,
      providerId: provider("catering"),
      name: t("Dîner livré", "Dinner delivered"),
      description: t("Un menu au choix, préparé par un traiteur.", "A menu of your choice, cooked by a caterer."),
      pricing: {
        mode: "optionPerPerson",
        options: [
          option("bordelais", "Menu bordelais", "Bordeaux menu", 3200),
          option("veggie", "Menu végétarien", "Vegetarian menu", 2800),
          option("seafood", "Menu de la mer", "Seafood menu", 3600),
        ],
      },
      deadline: { type: "dayBefore", anchor: "service", daysBefore: 0, time: "12:00" },
    },
    {
      propertyId: property.id,
      slug: "serene-stay",
      kind: "bundle",
      position: 0,
      name: t("Pack Séjour serein", "Easy stay bundle"),
      description: t(
        "Arrivée anticipée, départ tardif et un petit-déjeuner pour deux.",
        "Early check-in, late check-out and breakfast for two.",
      ),
      pricing: { mode: "flat", priceCents: 7900 },
      includes: ["earlyCheckIn", "lateCheckOut", "breakfast"],
      deadline: { type: "dayBefore", anchor: "arrival", daysBefore: 1, time: "12:00" },
    },
  ]);

  const accessToken = randomBytes(24).toString("base64url");
  await db.insert(schema.reservations).values({
    reference: "R-101",
    propertyId: property.id,
    guestName: "Julie Martin",
    locale: "fr",
    arrivalAt: parisDateTime("2027-01-08", "16:00"),
    departureAt: parisDateTime("2027-01-10", "11:00"),
    status: "confirmed",
    accessToken,
  });

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await db
      .insert(schema.adminUsers)
      .values({ email: ADMIN_EMAIL.toLowerCase(), name: "Admin", passwordHash })
      .onConflictDoUpdate({ target: schema.adminUsers.email, set: { passwordHash } });
    console.log(`Admin account ready: ${ADMIN_EMAIL}`);
  } else {
    console.warn("ADMIN_EMAIL or ADMIN_PASSWORD is empty: no admin account created.");
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  console.log(`Guest link for R-101: ${appUrl}/fr/g/${accessToken}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
