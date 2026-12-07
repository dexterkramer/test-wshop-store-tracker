# Shops provider verification

Run the read-only contract after seeding an isolated backend test environment. Pass the API root including any version prefix. Node 22+ is sufficient for the standalone check. It requires no npm dependencies.

```sh
node contracts/shops/verify.cjs https://staging.example.com/api/v1
```

Seed 2–20 shops whose English names contain Belleville, including ID `shop-1-5` named “Belleville Bakery” in English and “Boulangerie Belleville” in French. Each full name should match only that shop. Reserve `storetracker-contract-missing` as an absent ID. Other catalog records can be arbitrary.

The check follows one-item pages through the terminal null pointer, checks unique IDs and mobile-readable shop fields, compares localized list and detail results, and requests a missing shop in both languages. A mismatch exits nonzero. Run it from backend CI against the deployed test instance. Mobile CI runs the same assertions against the mock through Jest.
