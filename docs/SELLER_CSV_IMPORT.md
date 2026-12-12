# PURCHII seller catalogue CSV

Sellers upload and maintain their own catalogues from the Seller Portal. PURCHII does not upload products on a seller's behalf. Every CSV import creates private draft listings for moderation; it does not publish automatically.

## How sellers upload
1. Sign in to the seller account and make sure the store has been approved and activated.
2. Open Seller Portal → Products and inventory.
3. Download the CSV template, fill it with the seller's own products, then choose **Upload your CSV**.
4. Check the import result and open any draft listing to correct details or add images/documents.
5. Wait for PURCHII listing moderation before the product appears in the public catalogue.

## Columns

| Column | Required | Meaning |
|---|---|---|
| `name` | Yes | Product or vehicle title |
| `category` | Yes | Exact PURCHII category name |
| `price_zmw` | Yes | Price in Zambian kwacha; must be greater than zero |
| `quantity` | Yes | Whole-number stock quantity, zero or higher |
| `description` | Yes | Accurate description of the item |
| `image_url` | No | Complete HTTP(S) image URL; seller must have permission to use it |
| `condition` | No | `new`, `pre_owned` or `refurbished` |
| `make` | Vehicle only | Vehicle manufacturer |
| `model` | Vehicle only | Vehicle model |
| `year` | Vehicle only | Model year, 1950–2100 |
| `mileage_km` | No | Whole-number odometer reading |
| `fuel` | No | Fuel type |
| `transmission` | No | Transmission type |
| `body_type` | No | Sedan, SUV, hatchback, pickup, etc. |
| `engine_capacity` | No | Example: 1.8L |
| `colour` | No | Vehicle colour |
| `viewing_town` | No | Town where a vehicle can be viewed |
| `negotiable` | No | `true` or `false` |
| `sizes` | No | Size/pack options separated by `|`, e.g. `128GB|256GB` |
| `colours` | No | Colour options separated by `|`, e.g. `Black|Blue` |

For vehicles, use the exact category `Cars & Vehicles` and provide make, model and year. Vehicle listings must also receive private registration and proof-of-ownership documents through the edit-listing screen before an administrator can publish them.

## Import limits and validation
- CSV file must be smaller than 5 MB and include one header row plus at least one product row.
- Each import is limited to 500 product rows; split larger catalogues into multiple uploads.
- Condition must be `new`, `pre_owned` or `refurbished`. Vehicle fuel and transmission values are validated, and `negotiable` must be `true` or `false`.
- Required general fields must be present in the header. Size and colour columns are optional; separate options with `|` so commas in descriptions and names remain valid CSV values.
- Category names must match the current PURCHII category catalogue exactly.
- Prices, stock quantities, years and mileage are validated before records are created.
- An invalid row rejects the import rather than silently publishing partial or incorrect catalogue data.
- Images and documents are not embedded in the CSV. Upload private verification documents only through the secure seller portal.
- Do not include customer information, passwords, payment details or confidential supplier data in a product CSV.
