"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";

const RestaurantMap = dynamic(() => import("./RestaurantMap"), { ssr: false });

const BLACKLIST = new Set([
  "restaurant",
  "food",
  "point_of_interest",
  "establishment",
  "meal_takeaway",
  "store",
  "food_store",
  "fast_food_restaurant",
  "service",
  "food_delivery",
  "meal_delivery",
  "event_venue",
  "manufacturer",
  "confectionery",
  "wholesaler",
  "grocery_store",
  "catering_service",
  "association_or_organization",
  "fusion_restaurant",
  "gas_station",
  "halal_restaurant",
  "finance",
  "snack_bar",
  "convenience_store",
  "wedding_venue",
  "atm",
  "supplier",
  "supermarket",
  "live_music_venue",
  "lodging",
  "beer_garden",
  "liquor_store",
  "diner",
  "asian_fusion_restaurant",
  "ice_cream_shop",
  "sports_club",
]);

function wilsonScoreInterval(avgRating, numReviews, confidence, upper = false) {
  if (numReviews === 0) return 0;
  const p = avgRating / 5;
  const z = confidence;
  const denominator = 1 + z ** 2 / numReviews;
  const centreAdjustedProbability = p + z ** 2 / (2 * numReviews);
  const adjustedProbability =
    (centreAdjustedProbability +
      (upper ? 1 : -1) *
        z *
        Math.sqrt(
          (p * (1 - p)) / numReviews + z ** 2 / (4 * numReviews ** 2),
        )) /
    denominator;
  return adjustedProbability * 100;
}

export default function RestaurantTable({ data }) {
  const [confidence, setConfidence] = useState(1.96);
  const [bestMode, setBestMode] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [selectedType, setSelectedType] = useState("All");

  const uniqueTypes = useMemo(() => {
    if (!data) return ["All"];

    const counts = {};

    data.forEach((r) => {
      if (r.types && Array.isArray(r.types)) {
        r.types.forEach((t) => {
          counts[t] = (counts[t] || 0) + 1;
        });
      }
    });

    const validTypes = Object.keys(counts).filter((type) => {
      return !BLACKLIST.has(type) && counts[type] >= 25;
    });

    return ["All", ...validTypes.sort()];
  }, [data]);

  const sortedRestaurants = useMemo(() => {
    let filtered = data || [];

    if (selectedType !== "All") {
      filtered = filtered.filter((r) => r.types?.includes(selectedType));
    }

    const restaurantsWithScores = filtered.map((restaurant) => ({
      ...restaurant,
      wilson_score: wilsonScoreInterval(
        restaurant.rating,
        restaurant.num_reviews,
        confidence,
        !bestMode,
      ),
    }));

    if (restaurantsWithScores.length === 0) return [];

    if (bestMode) {
      const maxScore = Math.max(
        ...restaurantsWithScores.map((r) => r.wilson_score),
      );
      return restaurantsWithScores
        .map((r) => ({
          ...r,
          normalized_wilson_score: (r.wilson_score / maxScore) * 100,
        }))
        .sort((a, b) => b.wilson_score - a.wilson_score)
        .slice(0, 25);
    } else {
      const scores = restaurantsWithScores.map((r) => r.wilson_score);
      const minS = Math.min(...scores);
      const maxS = Math.max(...scores);
      return restaurantsWithScores
        .map((r) => ({
          ...r,
          normalized_wilson_score:
            ((r.wilson_score - minS) / (maxS - minS)) * 100,
        }))
        .sort((a, b) => a.wilson_score - b.wilson_score)
        .slice(0, 25);
    }
  }, [data, confidence, bestMode, selectedType]);

  const validRestaurantsForMap = useMemo(() => {
    return sortedRestaurants
      .filter(
        (r) =>
          typeof r.latitude === "number" && typeof r.longitude === "number",
      )
      .map((r) => ({
        name: r.name,
        address: r.address,
        lat: r.latitude,
        lng: r.longitude,
      }));
  }, [sortedRestaurants]);

  const truncateName = (name, maxLength = 35) =>
    name
      ? name.length > maxLength
        ? name.slice(0, maxLength) + "..."
        : name
      : "Unknown";

  const formatTypeName = (type) =>
    type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="my-4 space-y-2 bg-gray-200 rounded-sm p-2">
        <div className="flex flex-col gap-1 bg-gray-300 rounded-sm p-2">
          <label className="text-xs sm:text-sm text-gray-600">
            Filter by Cuisine
          </label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full p-2 rounded-sm border-gray-400 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
          >
            {uniqueTypes.map((type) => (
              <option key={type} value={type}>
                {type === "All" ? "All" : formatTypeName(type)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 bg-gray-300 rounded-sm p-2">
          <span className="text-xs sm:text-sm text-gray-600">Best</span>
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={!bestMode}
              onChange={() => setBestMode(!bestMode)}
            />
            <div className="relative w-11 h-6 bg-blue-600 rounded-full peer after:content-[''] after:absolute after:top-[2px] after:inset-s-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all after:translate-x-0 peer-checked:after:translate-x-full"></div>
          </label>
          <span className="text-xs sm:text-sm text-gray-600">Worst</span>
        </div>

        <div className="flex items-center gap-2 bg-gray-300 rounded-sm p-2">
          <span className="text-xs sm:text-sm text-gray-600">Table</span>
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={showMap}
              onChange={() => setShowMap(!showMap)}
            />
            <div className="relative w-11 h-6 bg-blue-600 rounded-full peer after:content-[''] after:absolute after:top-[2px] after:inset-s-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all after:translate-x-0 peer-checked:after:translate-x-full"></div>
          </label>
          <span className="text-xs sm:text-sm text-gray-600">Map</span>
        </div>

        <div className="bg-gray-300 rounded-sm p-2">
          <div className="flex justify-between items-center">
            <span className="text-xs sm:text-sm text-gray-600">
              Rating More Important
            </span>
            <span className="text-xs sm:text-sm text-gray-600">
              Num Reviews More Important
            </span>
          </div>
          <input
            type="range"
            min="1.0"
            max="7.0"
            step="0.02"
            value={confidence}
            onChange={(e) => setConfidence(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {!showMap ? (
        <table className="min-w-full table-auto border-collapse border border-gray-300 rounded-lg shadow-md overflow-hidden mt-6">
          <thead>
            <tr className="bg-blue-500 text-white text-xs sm:text-sm">
              <th className="text-left p-1 sm:p-2">#</th>
              <th className="text-left p-1 sm:p-2">Name</th>
              <th className="text-left p-1 sm:p-2">Rating</th>
              <th className="text-left p-1 sm:p-2">Reviews</th>
              <th className="text-left p-1 sm:p-2">Score</th>
            </tr>
          </thead>
          <tbody>
            {sortedRestaurants.map((restaurant, index) => (
              <tr
                key={index}
                className={`text-xs sm:text-sm transition duration-200 ${
                  typeof restaurant.latitude !== "number"
                    ? "bg-red-500 text-white"
                    : index % 2 === 0
                      ? "bg-gray-50 hover:bg-gray-100"
                      : "bg-white hover:bg-gray-100"
                }`}
              >
                <td className="p-1 sm:p-2">{index + 1}</td>
                <td className="p-1 sm:p-2">
                  <a
                    href={restaurant.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline font-medium"
                  >
                    {truncateName(restaurant.name)}
                  </a>
                </td>
                <td className="p-1 sm:p-2 font-mono">
                  {restaurant.rating?.toFixed(1)}
                </td>
                <td className="p-1 sm:p-2">{restaurant.num_reviews}</td>
                <td className="p-1 sm:p-2 font-semibold">
                  {restaurant.normalized_wilson_score?.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <RestaurantMap restaurants={validRestaurantsForMap} />
      )}
    </div>
  );
}
