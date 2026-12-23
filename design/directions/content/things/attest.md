---
order: 3
name: "Attest"
moment: "work"
state: "works"
line: "Catches a mistyped tax or ID number before it reaches an invoice."
clause: "a check that catches a wrong tax number before the invoice goes out"
glyph: "card"
play: "vat"
getLabel: "Get the package"
getHref: "https://www.nuget.org/packages/Attest"
codeHref: "https://github.com/Egoushka/attest"
note: "attest"
result: "It can tell you a number is well formed. It cannot tell you that the company exists."
---
A form accepts a wrong number, the invoice goes out, and the tax office sends it back three weeks later. The last digits of most of these numbers are there to catch a typo, so a program can notice at once.

Attest does that for 87 countries, inside your own .NET app, without sending the number anywhere.
