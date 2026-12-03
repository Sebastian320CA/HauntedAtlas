export { createPlaceFinder, detectBook, detectWholeBook, ANY_BOOK, GAZETTEER, MAJOR_CITIES, type BookGuess } from "./finder";
export { BOOKS, DRACULA, EIGHTY_DAYS, MARIA, getBook, type Book } from "./books";
export { createMatcher, resolveOverlaps } from "./matcher";
export { normalize, tokenize, editDistance, similarity } from "./normalize";
export { createMockPlaceFinder } from "./mock";
export { MOCK_BOOK_ID, MOCK_PLACES } from "./fixtures";
export { localizePlace } from "./localize";
