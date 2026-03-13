export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const fetchPokeApi = async <T>(url: string): Promise<T> => {
  try {
    const response = await fetch(url);
    
    if (response.status === 404) {
      throw new HttpError(404, 'Pokémon no existe');
    }
    
    if (!response.ok) {
      throw new HttpError(502, 'Falla una dependencia externa clave');
    }
    
    const data = await response.json();
    return data as T;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw new HttpError(502, 'Falla una dependencia externa clave');
  }
};