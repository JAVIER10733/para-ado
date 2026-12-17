/**
 * Wrapper para fetch con manejo de errores
 */
export async function loadJSON(url) {
  try {
    const response = await fetch(url, { 
      headers: { 'Accept': 'application/json' } 
    });
    
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    return await response.json();
  } catch (error) {
    console.error(`[Fetch Error] No se pudo cargar ${url}:`, error);
    return [];
  }
}