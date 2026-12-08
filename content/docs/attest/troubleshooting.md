---
title: "Troubleshooting"
description: "Fix what goes wrong with Attest: Not supported, Invalid checksum, a valid number rejected, CS0104, a throwing attribute, and a verdict that changed."
order: 9
section: "Guides"
---

Attest never throws on a value, so most problems arrive as an `IsValid` of false and an `ErrorMessage`. Each heading below is something you see. The messages come from [ValidationResult.cs](../../Attest/ValidationResult.cs) and the country classes.

## Every value is rejected with `Not supported`

The country has no validator, or the country has no rule for that kind. Both answer `Not supported`, and it is not a verdict on the value.

```csharp title="Ask before you read a rejection"
var validator = new CountryValidator();
bool hasRule = validator.Supports(Country.US, IdentifierKind.Vat); // false
bool hasCountry = CountryValidator.IsCountrySupported(Country.US); // true
```

`Country.XX` has no validator at all. 25 of the 435 country and kind pairs have no rule; [Kinds with no rule](reference.md#kinds-with-no-rule) lists them. [Tell a missing rule from a wrong value](validating.md#tell-a-missing-rule-from-a-wrong-value) shows how to branch on it.

## `Invalid checksum.` on a number that looks right

The number has the right shape and its check digit does not match. In most cases the number has a typo, or it is a made-up example. Check it against the issuing country's rule: [the quickstart](quickstart.md#validate-one-national-id) works the Belgian check number through by hand.

If you hold a real number that the issuing authority accepts, Attest may be wrong. See [A real number is rejected, or a wrong one accepted](#a-real-number-is-rejected-or-a-wrong-one-accepted).

## `Invalid format. The code must have this format ...`

The value's length or character set does not fit the kind. The example after the message is a value the rule accepts, so compare its shape with yours. Check that you called the method for the right kind: a company number goes to `ValidateEntity`, a VAT number to `ValidateVAT`, a person's tax code to `ValidateIndividualTaxCode`. If you do not know the kind, ask [with `Validate` and a category](validating.md#ask-by-category).

You do not need to strip separators first. `93.05.18-223.61` and `93051822361` are the same input ([Pass the value as it is printed](validating.md#pass-the-value-as-it-is-printed)).

## A number in another script is rejected

A digit outside 0-9 (Arabic-Indic, Devanagari, fullwidth) is rejected on purpose, not parsed, so the verdict is never made on digits the library did not read. Convert the digits to 0-9 before you call.

## A US ZIP code with a hyphen or space

`UnitedStatesValidator.ValidatePostalCode` keeps its separator, because it is part of ZIP+4. It accepts `12345`, `12345-6789` and `12345 6789`, and it trims the value instead of dropping punctuation.

## `IsValid` is true but `IsAmbiguous` is also true

The value is a valid personal identifier and a valid business identifier at once. Some countries issue one number to people and companies, and in a few a sole trader files VAT under a personal number. The library reports both readings instead of guessing. [Handle a number that serves two roles](validating.md#handle-a-number-that-serves-two-roles) says how to decide.

## `error CS0104: 'ValidationResult' is an ambiguous reference`

`Attest` and `System.ComponentModel.DataAnnotations` both define `ValidationResult`. A file that imports both namespaces and names the type does not compile. Alias one of them:

```csharp title="Alias the DataAnnotations type"
using DataAnnotationsResult = System.ComponentModel.DataAnnotations.ValidationResult;
```

## An attribute passes a value that should fail

- `null` passes by design. Add `[Required]` when the value is mandatory.
- `Validator.TryValidateObject` checks `[Required]` only, unless you pass `validateAllProperties: true`.
- The attribute's country is `Country.XX` and you expect a pass: it rejects every value except `null`, with the reason `Not supported`.

See [What an attribute does with a value](data-annotations.md#what-an-attribute-does-with-a-value).

## An attribute throws `ArgumentNullException`

The attribute's constructor throws when the country is not a defined `Country` value, for example `new VATAttribute((Country)9999)`. Use a member of the `Country` enum. An attribute's argument is fixed at compile time; to choose the country per record, call `CountryValidator` from `IValidatableObject` ([When the country comes from the data](data-annotations.md#when-the-country-comes-from-the-data)).

## The attribute's message does not say why

The message is `ValidationAttribute`'s own, built from the member name. Attest's reason goes to `validationContext.Items["Error"]`, and `Validator.TryValidateObject` gives each property its own context copy, so the reason is not in the one you passed. Use `Validator.TryValidateProperty`, or call `CountryValidator` directly ([Read Attest's reason](data-annotations.md#read-attests-reason)).

## A verdict changed after an upgrade

A patch release changes no verdict. A minor release may, because a corrected rule is a minor release. Read the changelog section of every minor you crossed ([What each release changed](upgrading.md#what-each-release-changed)), then re-check stored numbers ([Re-check what you stored](upgrading.md#re-check-what-you-stored)).

## A real number is rejected, or a wrong one accepted

Before you report it, check two lists. [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md) names the validators that check less than their country publishes, and says why each was left alone, usually because the check digit is not published. [CHANGELOG.md](../../CHANGELOG.md) lists what has been fixed, and the fix may be unreleased. Then report it with a number that the issuing authority or an official source confirms.

## Report a problem

Open an issue at <https://github.com/Egoushka/attest/issues/new/choose> and pick the form that fits:

- **Wrong verdict or crash**: a number that validates when it should not, is rejected when it should not be, or makes a validator throw.
- **Rule has changed**: a country replaced its rule, such as a new length, character set, separator or range.
- **Missing country or missing identifier kind**: a country or kind with no rule.

Include the Attest version (the package version in your project file), your .NET version, the country, the kind, the call you made and the result (`IsValid` and `ErrorMessage`). For a wrong verdict, cite the official source for the rule. Do not paste a real person's number: use a published example or one computed from the rule ([CONTRIBUTING.md](../../CONTRIBUTING.md) explains why every test number is computed). There is no mailing list or chat; the issue tracker is the only channel.
