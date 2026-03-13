import { fetchPokeApi } from './fun';
import { 
  PokeApiEvolutionChainNode, 
  PokemonInsightsResponse, 
  PokeApiPokemon, 
  PokeApiSpecies, 
  PokeApiEvolution, 
  PokeApiType 
} from './Base';

const extractChainNames = (node: PokeApiEvolutionChainNode): string[] => {
  const currentName = [node.species.name];
  
  if (!node.evolves_to || node.evolves_to.length === 0) {
    return currentName;
  }
  
  return currentName.concat(
    node.evolves_to.reduce((acc: string[], nextNode: PokeApiEvolutionChainNode) => 
      acc.concat(extractChainNames(nextNode)), 
    [])
  );
};

const uniqueSorted = (arr: string[]): string[] => {
  return arr.filter((item, index) => arr.indexOf(item) === index).sort();
};

export const getPokemonInsights = async (pokemonName: string): Promise<PokemonInsightsResponse> => {
  const normalizedName = pokemonName.toLowerCase();
  
  const pokemonData = await fetchPokeApi<PokeApiPokemon>(`https://pokeapi.co/api/v2/pokemon/${normalizedName}`);
  const speciesData = await fetchPokeApi<PokeApiSpecies>(pokemonData.species.url);
  const evolutionData = await fetchPokeApi<PokeApiEvolution>(speciesData.evolution_chain.url);
  
  const typeUrls = pokemonData.types.map(t => t.type.url);
  const typesData = await Promise.all(typeUrls.map(url => fetchPokeApi<PokeApiType>(url)));

  const totalStats = pokemonData.stats.reduce((total, curr) => total + curr.base_stat, 0);
  
  const baseStatsRecord = pokemonData.stats.reduce<Record<string, number>>((acc, curr) => {
    return { ...acc, [curr.stat.name]: curr.base_stat };
  }, {});

  const chainNames = extractChainNames(evolutionData.chain);
  const currentStageIndex = chainNames.indexOf(normalizedName);
  
  const nextEvolutions = (currentStageIndex !== -1 && currentStageIndex < chainNames.length - 1)
    ? [chainNames[currentStageIndex + 1]]
    : [];

  const damageMultipliers = typesData.reduce<Record<string, number>>((acc, typeData) => {
    let currentAcc = { ...acc };
    
    currentAcc = typeData.damage_relations.double_damage_from.reduce((innerAcc, t) => {
      return { ...innerAcc, [t.name]: (innerAcc[t.name] ?? 1) * 2 };
    }, currentAcc);

    currentAcc = typeData.damage_relations.half_damage_from.reduce((innerAcc, t) => {
      return { ...innerAcc, [t.name]: (innerAcc[t.name] ?? 1) * 0.5 };
    }, currentAcc);

    currentAcc = typeData.damage_relations.no_damage_from.reduce((innerAcc, t) => {
      return { ...innerAcc, [t.name]: 0 };
    }, currentAcc);

    return currentAcc;
  }, {});

  const weakAgainstRaw = Object.keys(damageMultipliers).filter(type => damageMultipliers[type] > 1);
  const resistantToRaw = Object.keys(damageMultipliers).filter(type => damageMultipliers[type] < 1 && damageMultipliers[type] > 0);

  return {
    name: normalizedName,
    id: pokemonData.id,
    types: pokemonData.types.map(t => t.type.name).sort(),
    baseStats: {
      hp: baseStatsRecord['hp'] || 0,
      attack: baseStatsRecord['attack'] || 0,
      defense: baseStatsRecord['defense'] || 0,
      specialAttack: baseStatsRecord['special-attack'] || 0,
      specialDefense: baseStatsRecord['special-defense'] || 0,
      speed: baseStatsRecord['speed'] || 0,
      total: totalStats
    },
    evolution: {
      evolutionStages: chainNames.length,
      chainNames: chainNames,
      nextEvolutions: nextEvolutions
    },
    typeMatchups: {
      weakAgainst: uniqueSorted(weakAgainstRaw),
      resistantTo: uniqueSorted(resistantToRaw)
    }
  };
};