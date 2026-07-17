# FRONTLINE — Theater Command

A self-contained browser RTS battle prototype. Open `index.html` in a modern desktop browser; no build step or package installation is required.

## Deploying to Vercel

The root-level `vercel.json` explicitly rewrites all paths to `index.html`, so direct visits and refreshes use the game entry point. When the Vercel project is connected to this repository, pushing a commit to its configured production branch automatically triggers a deployment. Deployments are **not** automatic until that Git integration is connected; Vercel dashboard deployments also require a redeploy after configuration changes. Set the Vercel **Root Directory** to this repository root (the folder containing `vercel.json`).

## Display troubleshooting

If the HUD appears but the battlefield is dark, first check the top-left **BUILD 0.5.0** indicator. If it is absent, Vercel is serving an older deployment and needs a redeploy. If it is present, make sure the deployment includes the latest commit. The renderer now composites fog **before** unit rendering, so friendly units and enemy contacts inside friendly vision remain visible above the shroud. If an older Vercel deployment is cached, use **Redeploy** in the Vercel dashboard after merging.

## Commander controls

| Input                  | Action                                    |
| ---------------------- | ----------------------------------------- |
| Left-click drag        | Select friendly units                     |
| Right-click            | Send selected units in a spaced formation |
| Mouse at a screen edge | Pan across the 3,000 × 3,000 battlefield  |
| Mouse wheel            | Zoom the tactical camera                  |
| Reset button           | Start a fresh battle                      |
| Field Manual           | Pause and review objectives/controls      |

## Gameplay systems

- **Battlefield presentation:** animated human soldiers have distinct uniforms, helmets, legs, weapons, and walking motion; tanks have armored silhouettes; villages and trees provide a readable lived-in battlefield.
- **Fog of war:** hostile units are hidden outside blue-unit vision ranges; fog is recalculated every frame, so it closes when forces retreat or die.
- **Unit roles:** riflemen move quickly, snipers see/fire farther but are fragile, tanks absorb damage and crush sandbags, and the Juggernaut is an elite armored unit.
- **Combat effects:** bullet impacts produce short-lived muzzle/impact flashes, making firefights easier to read while preserving the tactical view.
- **Combat and cover:** units stop in range, aim, then fire spread-based projectile tracers. Sandbags give nearby troops a 75% deflection chance and reduce penetrating damage. Tanks destroy sandbags on contact.
- **Morale:** damage and nearby allied deaths lower morale. At morale below 35, a unit panics, turns pink, loses player commands and fire control, and flees home until it has calmed down.
- **Enemy commander:** every five seconds, the red faction calculates the friendly center of mass and issues a coordinated formation assault.
- **Economy:** passive supply income is supplemented by periodic supply trucks. Credits deploy standard units. Gold deploys the Juggernaut through the authorization panel.
- **Objectives and replay:** victory comes from eliminating the hostile force or holding the enemy command base until its capture meter fills. Enemy occupation of the home base causes defeat. The Reset control restores a clean match, and victorious sectors increment a local browser win counter.

## Verification

```bash
npm run check
npm test
```

The static test suite verifies that the shipped page, player guide, and each required core gameplay system are present. It complements browser playtesting; it does not replace it.
