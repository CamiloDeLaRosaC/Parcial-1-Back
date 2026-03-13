export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
  total?: number;
}

export interface PokeApiStat {
  base_stat: number;
  stat: { name: string };
}

export interface PokeApiTypeSlot {
  type: { name: string; url: string };
}

export interface PokeApiPokemon {
  id: number;
  name: string;
  stats: PokeApiStat[];
  types: PokeApiTypeSlot[];
  species: { url: string };
}

export interface PokeApiDamageRelations {
  double_damage_from: { name: string }[];
  half_damage_from: { name: string }[];
  no_damage_from: { name: string }[];
}

export interface PokeApiType {
  damage_relations: PokeApiDamageRelations;
}

export interface PokeApiSpecies {
  evolution_chain: { url: string };
}

export interface PokeApiEvolutionChainNode {
  species: { name: string };
  evolves_to: PokeApiEvolutionChainNode[];
}

export interface PokeApiEvolution {
  chain: PokeApiEvolutionChainNode;
}

export interface PokemonInsightsResponse {
  name: string;
  id: number;
  types: string[];
  baseStats: BaseStats;
  evolution: {
    evolutionStages: number;
    chainNames: string[];
    nextEvolutions: string[];
  };
  typeMatchups: {
    weakAgainst: string[];
    resistantTo: string[];
  };
}