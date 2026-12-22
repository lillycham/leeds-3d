{
  description = "Briggate to the market, as a paper model";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "aarch64-darwin" "x86_64-darwin" "aarch64-linux" "x86_64-linux" ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (s: f nixpkgs.legacyPackages.${s});
    in
    {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [ pkgs.nodejs_24 ];
          # Charter's free descendant. Only its outlines go into the page, so readers need no font.
          LETTER_FONTS = "${pkgs.charis}/share/fonts/truetype";
        };
      });

      # The baked city is committed, so the build never needs the network.
      packages = forAllSystems (pkgs: {
        default = pkgs.buildNpmPackage {
          pname = "leeds-3d";
          version = "0.1.0";
          src = self;
          nodejs = pkgs.nodejs_24;
          npmDeps = pkgs.importNpmLock { npmRoot = ./.; };
          npmConfigHook = pkgs.importNpmLock.npmConfigHook;
          installPhase = "cp -r dist $out";
        };
      });
    };
}
