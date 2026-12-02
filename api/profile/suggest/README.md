# Profile auto-populate: API (feature folder)

Handlers for `/api/profile/suggest/<action>`. `_router.ts` maps action names to
underscore-prefixed handler files, matching the company's router/handler layout.
Copied into the company codebase as a unit at integration, then registered on the
profile router behind its existing session guard. Do not import from `mocks/`.

The only API handler in this feature is `POST /api/profile/suggest/extract-text`,
which accepts a PDF or DOCX upload and returns cleaned text. The dev harness then
passes that text to its internal, rule-based profile-field extractor; profile
field extraction does not make another API request.
