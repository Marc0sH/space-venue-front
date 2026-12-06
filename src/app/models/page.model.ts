//Respuesta paginada del back: el Page de Spring serializado como { content, page }
export interface Page<T> {
    content: T[],
    page: {
        size: number, // Elemntos por pagina
        number: number, //Página actual
        totalElements: number,//Elementos totales
        totalPages: number // Paginas totales
    }
}
