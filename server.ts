import express, { Request, Response } from 'express';
import { getPokemonInsights } from './en1';
import { simulateBattle } from './en2';
import { HttpError } from './fun';

const app = express();
app.use(express.json());

app.get('/v1/pokemon/insights/:pokemonName', async (req: Request, res: Response): Promise<void> => {
  const pokemonName = req.params.pokemonName as string;
  
  if (!pokemonName) {
    res.status(400).json({ error: 'Falta un parámetro requerido' });
    return;
  }

  try {
    const data = await getPokemonInsights(pokemonName);
    res.status(200).json(data);
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
});

app.get('/v1/pokemon/battle/:pokemon1/:pokemon2', async (req: Request, res: Response): Promise<void> => {
  const pokemon1 = req.params.pokemon1 as string;
  const pokemon2 = req.params.pokemon2 as string;

  if (!pokemon1 || !pokemon2) {
    res.status(400).json({ error: 'Faltan parámetros requeridos' });
    return;
  }

  try {
    const data = await simulateBattle(pokemon1, pokemon2);
    res.status(200).json(data);
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor Express ejecutándose en el puerto ${PORT}`);
});