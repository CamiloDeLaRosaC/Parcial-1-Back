import { getPokemonInsights } from './en1';
import { BaseStats, PokemonInsightsResponse, PokeApiType } from './Base';
import { fetchPokeApi } from './fun';

const calculateBattleScore = (stats: BaseStats): number => {
  const rawScore = (stats.hp * 0.20) + 
                   (stats.attack * 0.25) + 
                   (stats.defense * 0.15) +
                   (stats.specialAttack * 0.20) + 
                   (stats.specialDefense * 0.10) + 
                   (stats.speed * 0.10);
  return Math.round(rawScore * 100) / 100;
};

const getTypeData = async (typeName: string) => fetchPokeApi<PokeApiType>(`https://pokeapi.co/api/v2/type/${typeName}`);

export const simulateBattle = async (pokemon1Name: string, pokemon2Name: string) => {
  const p1 = await getPokemonInsights(pokemon1Name);
  const p2 = await getPokemonInsights(pokemon2Name);

  const p1BattleScore = calculateBattleScore(p1.baseStats);
  const p2BattleScore = calculateBattleScore(p2.baseStats);

  const p1TypeDetails = await Promise.all(p1.types.map(getTypeData));
  const p2TypeDetails = await Promise.all(p2.types.map(getTypeData));

  const p1Adv = p2.types.filter((p2TypeName, index) => {
    const p2Weaknesses = p2TypeDetails[index].damage_relations.double_damage_from.map(t => t.name);
    return p1.types.some(p1TypeName => p2Weaknesses.includes(p1TypeName));
  });

  const p1Dis = p2.types.filter((p2TypeName) => {
    return p1TypeDetails.some(p1TypeData => {
      const p1Weaknesses = p1TypeData.damage_relations.double_damage_from.map(t => t.name);
      return p1Weaknesses.includes(p2TypeName);
    });
  });

  const p2Adv = p1.types.filter((p1TypeName, index) => {
    const p1Weaknesses = p1TypeDetails[index].damage_relations.double_damage_from.map(t => t.name);
    return p2.types.some(p2TypeName => p1Weaknesses.includes(p2TypeName));
  });

  //Profe venusaur tiene desventaja ante tipo vuelo tmb pero en el ejemplo del parcial no sale,
  //pero en el endpoint lo deje pq pues es correcto 
  //Venusaur, como tipo Planta/Veneno, es especialmente débil ante ataques de tipo Fuego, Hielo, Psíquico y Volador.

  const p2Dis = p1.types.filter((p1TypeName) => {
    return p2TypeDetails.some(p2TypeData => {
      const p2Weaknesses = p2TypeData.damage_relations.double_damage_from.map(t => t.name);
      return p2Weaknesses.includes(p1TypeName);
    });
  });

  const p1PointsAdded = p1Adv.length * 20;
  const p1PointsSubtracted = p1Dis.length * 20;
  
  const p2PointsAdded = p2Adv.length * 20;
  const p2PointsSubtracted = p2Dis.length * 20;

  const p1FinalScore = Math.round((p1BattleScore + p1PointsAdded - p1PointsSubtracted) * 100) / 100;
  const p2FinalScore = Math.round((p2BattleScore + p2PointsAdded - p2PointsSubtracted) * 100) / 100;

  let winner = "draw";
  let reason = "Ambos Pokémon tienen el mismo puntaje de combate.";
  
  if (p1FinalScore > p2FinalScore) {
    winner = p1.name;
  } else if (p2FinalScore > p1FinalScore) {
    winner = p2.name;
  }

  const scoreDifference = Math.round(Math.abs(p1FinalScore - p2FinalScore) * 100) / 100;

  if (winner !== "draw") {
    const isP1Winner = winner === p1.name;
    const winnerName = isP1Winner ? p1.name : p2.name;
    const loserName = isP1Winner ? p2.name : p1.name;
    const wBattleScore = isP1Winner ? p1BattleScore : p2BattleScore;
    const lBattleScore = isP1Winner ? p2BattleScore : p1BattleScore;
    const wPointsAdded = isP1Winner ? p1PointsAdded : p2PointsAdded;
    const lPointsAdded = isP1Winner ? p2PointsAdded : p1PointsAdded;
    
    const wNameCap = winnerName.charAt(0).toUpperCase() + winnerName.slice(1);
    const lNameCap = loserName.charAt(0).toUpperCase() + loserName.slice(1);

    if (wBattleScore > lBattleScore && wPointsAdded > lPointsAdded) {
      reason = `${wNameCap} tiene ventaja de tipo y además mejores estadísticas base.`;
    } else if (wPointsAdded > lPointsAdded) {
      reason = `${wNameCap} tiene ventaja de tipo frente a ${lNameCap}.`;
    } else if (wBattleScore > lBattleScore) {
      reason = `${wNameCap} tiene mejores estadísticas base que ${lNameCap}.`;
    } else {
      reason = `${wNameCap} obtuvo un puntaje final mayor en la simulación de combate.`;
    }
  }

  const formatCombatant = (data: PokemonInsightsResponse, bScore: number, adv: string[], dis: string[], pAdd: number, pSub: number, fScore: number) => ({
    name: data.name,
    id: data.id,
    types: data.types,
    stats: {
      hp: data.baseStats.hp,
      attack: data.baseStats.attack,
      defense: data.baseStats.defense,
      specialAttack: data.baseStats.specialAttack,
      specialDefense: data.baseStats.specialDefense,
      speed: data.baseStats.speed
    },
    totalStats: data.baseStats.total,
    battleScore: bScore,
    typeAdvantages: adv,
    typeDisadvantages: dis,
    pointsAdded: pAdd,
    pointsSubtracted: pSub,
    finalScore: fScore
  });

  return {
    pokemon1: formatCombatant(p1, p1BattleScore, p1Adv, p1Dis, p1PointsAdded, p1PointsSubtracted, p1FinalScore),
    pokemon2: formatCombatant(p2, p2BattleScore, p2Adv, p2Dis, p2PointsAdded, p2PointsSubtracted, p2FinalScore),
    result: { winner, scoreDifference, reason }
  };
};