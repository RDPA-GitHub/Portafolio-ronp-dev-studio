import { INTERFACE_CALLOUTS } from './callouts';
import type { ManualContent } from './types';

export const MANUAL_EN: ManualContent = {
  ui: {
    title: 'User guide',
    subtitle: 'Parametric 3D modeling',
    contents: 'Contents',
    search: 'Search the guide',
    noResults: 'No chapter matches “{q}”.',
    chapterOf: 'Chapter {n} of {total}',
    previous: 'Previous',
    next: 'Next',
    close: 'Close the guide',
    enlarge: 'View the image at full size',
    holeHead: ['Size', 'Clearance hole', 'Counterbore', 'Depth', 'Countersink 90°'],
    tip: 'Tip',
    note: 'Note',
    warn: 'Heads up',
  },
  chapters: [
    {
      id: 'bienvenida',
      icon: 'start',
      title: 'Welcome and first steps',
      lead: 'What you can do with the modeler and how to get started in under a minute.',
      blocks: [
        {
          type: 'p',
          text: 'This modeler works like mechanical CAD software: you build each part from an **ordered list of features** (a box, a hole, a pattern…) and every feature keeps its dimensions. Change a number and the part rebuilds itself, with nothing to redraw.',
        },
        {
          type: 'list',
          items: [
            '**Parts**: solids, extruded or revolved sketches, standard holes, gears and patterns.',
            '**Assemblies**: put several parts together, give them motion and check that nothing collides.',
            '**Technical drawings**: standard views with dimensions and a title block, as PDF or PNG.',
            '**Render**: realistic images with studio lighting.',
            '**3D printing**: mass, estimated filament, print-bed check and export to 3MF or STL.',
          ],
        },
        { type: 'h', text: 'Getting started' },
        {
          type: 'figure',
          img: 'plantillas',
          alt: '“Start a model” window with five templates: blank part, L bracket, flange, spur gear and gear train.',
          caption: 'When the app opens, pick a template or a blank part.',
          narrow: 620,
        },
        {
          type: 'steps',
          items: [
            'When the app opens, **Start a model** appears.',
            'Choose **Blank part** to design from scratch, or a template to see a finished example: **L bracket**, **6-bolt flange**, **Spur gear** or **Gear train** (an animated assembly).',
            'The page scrolls to the workspace and the part appears in 3D. Change any dimension of a template to learn how it is built.',
          ],
        },
        {
          type: 'tip',
          text: 'Templates are the fastest way to learn: select each feature in the tree on the left and look at its parameters.',
        },
        {
          type: 'note',
          text: 'You need a browser with 3D graphics (WebGL) enabled; current browsers have it. To save models to your history you must be signed in.',
        },
      ],
    },
    {
      id: 'interfaz',
      icon: 'layout',
      title: 'Get to know the interface',
      lead: 'The nine areas of the workspace and what each one is for.',
      blocks: [
        {
          type: 'figure',
          img: 'interfaz',
          alt: 'Workspace with the L bracket template and its areas numbered 1 to 9.',
          caption: 'Hover over each number in the list to find it in the picture.',
          callouts: INTERFACE_CALLOUTS,
          legend: [
            {
              n: 1,
              title: 'Work modes',
              text: '**Part**, **Assembly**, **Drawing** and **Render**. Each mode changes the command bar and the panels.',
            },
            {
              n: 2,
              title: 'Command bar',
              text: 'The tools for the current mode, grouped: Solids, Sketch, Mechanical and Patterns in Part mode.',
            },
            {
              n: 3,
              title: 'Undo, export and full screen',
              text: 'Undo and redo, the **Export** menu and the full-screen button.',
            },
            {
              n: 4,
              title: 'Feature tree',
              text: 'The active part and the ordered list of features that build it. In Assembly it lists the components.',
            },
            {
              n: 5,
              title: '3D view',
              text: 'The model. Click a face to select the feature that created it.',
            },
            {
              n: 6,
              title: 'View tools',
              text: 'Fit, orientation, style, projection, section, measure, grid, snapshot and shortcuts.',
            },
            {
              n: 7,
              title: 'View cube',
              text: 'Click a face of the cube to look from that side; the button below returns to the home view.',
            },
            {
              n: 8,
              title: 'Properties panel',
              text: 'Whatever is selected: a feature’s parameters, or the part’s material and mass properties.',
            },
            {
              n: 9,
              title: 'Status bar',
              text: 'Units, selection, volume, mass and how long the last rebuild took.',
            },
          ],
        },
        {
          type: 'table',
          head: ['Mode', 'What it is for'],
          rows: [
            ['Part', 'Design each part with its feature tree.'],
            ['Assembly', 'Place parts together, simulate motion and check interference.'],
            ['Drawing', 'Generate the technical drawing of a part or the assembly.'],
            ['Render', 'See the model with realistic materials and capture images.'],
          ],
        },
        {
          type: 'tip',
          text: 'Every button shows its name when you hover over it. The **WASM** badge (top right) means the geometry kernel is ready.',
        },
      ],
    },
    {
      id: 'vista',
      icon: 'view',
      title: 'Navigating the 3D view',
      lead: 'Orbit, pan, zoom, orient and cut the model to look inside.',
      blocks: [
        { type: 'h', text: 'Mouse' },
        {
          type: 'keys',
          rows: [
            ['Drag with the left button', 'Orbit the view'],
            ['Drag with the right button or wheel', 'Pan'],
            ['Wheel', 'Zoom toward the cursor'],
            ['Click a face', 'Select the feature (Part) or component (Assembly)'],
          ],
        },
        { type: 'h', text: 'Orienting' },
        {
          type: 'list',
          items: [
            '**View cube**: click Front, Top, Right… to turn with a smooth animation.',
            'Keys [[1]] to [[7]]: Front, Top, Right, Back, Bottom, Left and Isometric.',
            '[[F]] or **Zoom to fit**: frames the whole model.',
            '**Perspective / Orthographic**: orthographic keeps proportions, ideal for comparing sizes.',
          ],
        },
        { type: 'h', text: 'Display styles' },
        {
          type: 'table',
          head: ['Style', 'When to use it'],
          rows: [
            ['Shaded with edges', 'The everyday working style: faces are easy to tell apart.'],
            ['Shaded', 'A cleaner look, without lines.'],
            ['Edges only', 'See the whole structure, hidden parts included.'],
            ['X-ray', 'See-through parts to look at what is inside or behind.'],
          ],
        },
        { type: 'h', text: 'Section view' },
        {
          type: 'figure',
          img: 'seccion',
          alt: 'Flange cut in half with the section view; the cut material shows in red.',
          caption: 'The section cuts the model with a plane; the cut material is painted red.',
        },
        {
          type: 'steps',
          items: [
            'Press **Section view** (the scissors icon) in the view tools.',
            'Choose the section plane **X**, **Y** or **Z**.',
            'Move **Section position** to sweep through the part; **Flip side** shows the other half.',
            'Untick the box in the panel to remove the section.',
          ],
        },
        { type: 'h', text: 'Measuring' },
        {
          type: 'steps',
          items: [
            'Press **Measure distance** or the [[M]] key.',
            'Click two points on the model.',
            'The distance and its ΔX, ΔY and ΔZ components appear at the top, in millimeters.',
            'Press [[Esc]] or **Clear measurement** to finish.',
          ],
        },
        {
          type: 'tip',
          text: '**Save PNG image** downloads exactly what you see in the view. For a presentation image use Render mode.',
        },
      ],
    },
    {
      id: 'primera-pieza',
      icon: 'tutorial',
      title: 'Your first part, step by step',
      lead: 'A plate with four M5 holes, ready to print, in about five minutes.',
      blocks: [
        {
          type: 'p',
          text: 'You will create an 80 × 50 × 10 mm plate with rounded corners and four through holes. Along the way you will use the three basic ideas: **solid**, **cut** and **pattern**.',
        },
        { type: 'h', text: '1. The plate' },
        {
          type: 'steps',
          items: [
            'In the top bar press **New** and choose **Blank part**.',
            'In the command bar, Solids group, press **Box**. It appears in the tree as “Box 1”.',
            'In the right panel type **Width (X)** = 80, **Depth** = 50 and **Height (Z)** = 10. Each value applies instantly.',
            'Type **Fillet radius** = 5 to round the four corners.',
          ],
        },
        {
          type: 'tip',
          text: 'Fields accept arithmetic: you can type “40*2” instead of 80. You can also drag a field’s name sideways to change its value.',
        },
        { type: 'h', text: '2. The first hole' },
        {
          type: 'steps',
          items: [
            'Press **Hole** (Mechanical group). It lands at the center of the top face.',
            'In **Size** choose **M5**. The hole is Ø 5.5 mm, the normal clearance for an M5 screw.',
            'Leave **Through all** on.',
            'Under **Placement → Position** type X = -30 and Y = -15. Z stays at 10, the top face.',
          ],
        },
        { type: 'h', text: '3. Repeat the hole' },
        {
          type: 'steps',
          items: [
            'With the hole selected, press **Linear pattern** (Patterns group). **Feature to repeat** already shows “Hole 1”.',
            '**Direction** = X axis, **Count** = 2 and **Spacing** = 60.',
            '**Second direction** = Y axis, **Count (2nd direction)** = 2 and **Spacing (2nd direction)** = 30.',
            'There are now four holes, one near each corner.',
          ],
        },
        { type: 'h', text: '4. Material and printing' },
        {
          type: 'steps',
          items: [
            'Press [[Esc]] to clear the selection: the panel shows the **Part properties**.',
            'In **Material** choose **PLA**. You will see the mass, the estimated filament and whether the part fits your print bed.',
            'Press **Export → 3MF · 3D printing (recommended)** and open the file in your slicer.',
          ],
        },
        {
          type: 'note',
          text: 'Now try changing the box width to 100: the plate grows and the holes stay put, because every feature remembers its dimensions. That is how parametric CAD works.',
        },
        {
          type: 'tip',
          text: 'Save your work with **Save to my history** or [[Ctrl]] + [[S]].',
        },
      ],
    },
    {
      id: 'operaciones',
      icon: 'features',
      title: 'Features and the tree',
      lead: 'How a part is built, how to edit any step and what each tool does.',
      blocks: [
        {
          type: 'figure',
          img: 'operacion',
          alt: 'A hole selected in the tree, with its parameters in the right panel.',
          caption: 'When you select a feature, the panel shows its parameters and placement.',
        },
        { type: 'h', text: 'Add, cut or intersect' },
        {
          type: 'p',
          text: 'Each feature acts on what already exists, shown in the tree with a colored badge:',
        },
        {
          type: 'list',
          items: [
            '**Add** (+): adds material. This is how solids, extrusions and gears work.',
            '**Cut** (−): removes material. This is how holes work; any solid can cut.',
            '**Intersect**: keeps only what it shares with the previous shape.',
          ],
        },
        { type: 'h', text: 'Tools in the command bar' },
        {
          type: 'cards',
          items: [
            {
              kind: 'box',
              text: 'Block with filleted vertical edges or all edges, and an optional open-top shell.',
            },
            { kind: 'cylinder', text: 'Cylinder, or a tube when you give it a shell thickness.' },
            { kind: 'cone', text: 'Cone or truncated cone with bottom and top radii.' },
            { kind: 'sphere', text: 'Sphere by its radius.' },
            {
              kind: 'torus',
              text: 'Ring with a round cross-section. Set to Cut it makes grooves, for example for O-rings.',
            },
            {
              kind: 'sketch',
              text: 'Dimensioned 2D profile on an origin plane or a face; extrude and revolve consume it.',
            },
            {
              kind: 'extrude',
              text: 'Gives a sketch depth: join, cut or intersect, to a distance or through all.',
            },
            { kind: 'revolve', text: 'Spins a sketch around its axis: shafts, pulleys, cups.' },
            { kind: 'hole', text: 'Metric holes M2–M12, through or blind, with a head recess.' },
            { kind: 'gear', text: 'Involute spur gear by module and number of teeth.' },
            { kind: 'linearPattern', text: 'Repeat a feature in one or two directions.' },
            { kind: 'circularPattern', text: 'Repeat a feature around an axis.' },
            { kind: 'mirror', text: 'Mirrored copy of a feature across a plane.' },
          ],
        },
        { type: 'h', text: 'Working with the tree' },
        {
          type: 'list',
          items: [
            '**Select**: click the feature, in the tree or on its face in the 3D view. The selected feature is highlighted on the model.',
            '**Insert in between**: with a feature selected, a new one is added right below it.',
            '**Suppress**: the eye icon (on hover) turns the feature off without deleting it, to compare with and without it.',
            '**Reorder**: **Move up the tree** and **Move down the tree** at the bottom of the panel. Order matters: a hole only cuts what exists before it.',
            '**Duplicate** and **Delete** (also with the [[Delete]] key).',
            '**Rename**: change the name in the field at the top of the panel.',
            '**Nested sketches**: each extrude or revolve shows the sketch it comes from underneath. Double-click the feature to edit it; double-click the sketch to change its dimensions.',
            '**Right-click** a row to open the menu for that feature (see “Right-click menu”).',
          ],
        },
        { type: 'h', text: 'Dimension fields' },
        {
          type: 'keys',
          rows: [
            ['Type “40/2” or “3*12+5”', 'Calculates the result'],
            ['Drag the field’s name', 'Changes the value; [[Shift]] ×10 and [[Alt]] ×0.1'],
            ['[[↑]] / [[↓]]', 'One step up or down'],
            ['[[Enter]]', 'Confirm'],
            ['[[Esc]]', 'Restore the previous value'],
          ],
        },
        {
          type: 'warn',
          title: 'Warnings in the tree',
          text: 'A warning icon next to a feature means there is a problem: impossible dimensions, a feature that doesn’t touch the part or a pattern with nothing to repeat. Hover over it to read the details.',
        },
        { type: 'h', text: 'Several parts' },
        {
          type: 'p',
          text: 'Above the tree is the **Active part**. Its buttons create a **New part**, duplicate the current one or delete it. Each part has its own tree, material and color, and all of them can be used in the assembly.',
        },
      ],
    },
    {
      id: 'croquis',
      icon: 'sketch',
      title: 'Sketches, extrude and revolve',
      lead: 'As in mechanical CAD: first the sketch with its dimensions, then the feature.',
      blocks: [
        {
          type: 'p',
          text: 'Parts are built in three steps: **pick a plane**, **draw and dimension** the profile (dimensions drive the geometry), then turn it into a solid with an **Extrude** or a **Revolve**. The sketch is kept inside the feature, so you can go back to it at any time.',
        },
        { type: 'h', text: '1. Pick the plane' },
        {
          type: 'figure',
          img: 'plano-croquis',
          alt: '3D view with the three origin planes highlighted in orange and the prompt to pick one.',
          caption: 'A blank part starts here: the origin planes in view, ready for you to pick one.',
        },
        {
          type: 'steps',
          items: [
            'Press **2D sketch** on the command bar (or the [[S]] key).',
            'Pick **XY · top**, **XZ · front** or **YZ · right**, in the prompt or by clicking the orange plane in the view.',
            'They are also in the tree, under **Origin and planes**: click to select a plane, double-click to create the sketch, and use the **eye** to show or hide them.',
            'Once you pick the plane, the view turns to face it and you draw **with the part behind**.',
            'To draw on the part, click a **flat face**: the sketch sits on it (also right-click → **Sketch on this face**).',
          ],
        },
        { type: 'h', text: '2. Draw with dimensions' },
        {
          type: 'figure',
          img: 'croquis',
          alt: 'Sketch with a dimensioned 80 × 50 rectangle and a Ø 20 subtracting circle, showing “2 dimensions missing”.',
          caption:
            'Every value you type becomes a dimension. The status shows how many are missing for a fully dimensioned sketch.',
        },
        {
          type: 'table',
          head: ['Tool', 'How to use it'],
          rows: [
            [
              'Line [[L]]',
              'Click each vertex; type the length (Tab: angle) and [[Enter]]. Click the first point to close. It snaps to horizontal or vertical (═ / ‖).',
            ],
            [
              'Rectangle [[R]]',
              'Click one corner, then the opposite one, or type width, [[Tab]], height and [[Enter]].',
            ],
            [
              'Circle [[C]]',
              'Click the center, then click for the size, or type the diameter and [[Enter]].',
            ],
            ['Slot and polygon', 'The same: two clicks or typed values.'],
            [
              'Dimension [[D]]',
              'Click an edge, a circle or the center (+) of a shape to dimension it; type the value and [[Enter]].',
            ],
            ['Select', 'Drag shapes or handles; dimensioned values stay fixed.'],
          ],
        },
        {
          type: 'list',
          items: [
            'While drawing, the **dynamic input** appears next to the cursor: just type the number, [[Tab]] switches field and [[Esc]] cancels.',
            '**Double-click a dimension** to change its value: the shape follows the new size.',
            'Each shape can **Add** to or **Subtract** from the profile: a subtracting circle inside a rectangle leaves a window.',
            'The **Fully dimensioned** (green) or **N dimensions missing** (amber) status helps you not leave sizes to chance.',
            '**Exact size on every side**: with a shape selected, each side shows its measurement in a dashed box; click it, type the value and press Enter (or Tab for the next side).',
            'The wheel zooms; drag with the right button to pan the canvas. A right-click without dragging opens the tool menu.',
          ],
        },
        {
          type: 'tip',
          text: 'When you are done, press **Finish sketch**. A notice shows the next step: **Extrude** ([[E]]) or **Revolve** ([[R]]). An empty sketch is discarded automatically.',
        },
        { type: 'h', text: '3. Extrude' },
        {
          type: 'figure',
          img: 'extrusion',
          alt: 'Extrude preview with the orange distance arrow and the properties panel on the right.',
          caption: 'The extrude panel with a live preview. Drag the orange arrow to change the distance.',
        },
        {
          type: 'steps',
          items: [
            'Press **Extrude** ([[E]]). A finished sketch is used as the **Profile**; if there is none, you are asked to create one first.',
            'Under **Behavior**, choose the **Direction** (Default, Flipped or Symmetric) and the **Extents**: a **Distance** or **Through all**.',
            'Type the distance or **drag the arrow** in the view: it moves in 0.5 mm steps.',
            'Under **Output**, choose **Join** (adds material), **Cut** (removes it) or **Intersect** (keeps the common part). When you switch to Cut, the direction turns towards the part by itself.',
            'Press **OK** ([[Enter]]) or **Cancel** ([[Esc]]). Nothing enters the history until you accept.',
          ],
        },
        {
          type: 'p',
          text: 'In the tree, the feature shows its sketch nested underneath, as in Inventor. **Double-click** the feature to reopen this panel; double-click the sketch to change its dimensions.',
        },
        {
          type: 'table',
          head: ['Advanced option', 'Effect'],
          rows: [
            ['Top face scale', 'Below 100 % makes a tapered shape; above 100 % flares it out.'],
            ['Twist', 'Rotates the profile as it grows: helices, knobs, vases.'],
          ],
        },
        { type: 'h', text: '4. Revolve' },
        {
          type: 'p',
          text: 'Draw the outline on one side of the **vertical axis of the sketch** and press **Revolve** ([[R]]): the shape spins around that axis. **Full (360°)** gives a closed part; less gives a sector, which you can flip with **Direction**.',
        },
      ],
    },
    {
      id: 'modificar',
      icon: 'features',
      title: 'Keep working on the part',
      lead: 'Pick an edge or a face of the solid and modify it: chamfer, fillet, hole, shell or push.',
      blocks: [
        {
          type: 'figure',
          img: 'modificar',
          alt: 'Hexagonal prism with two highlighted chamfered edges and the chamfer panel on the right.',
          caption: 'Editing a chamfer: the picked edges are highlighted and the result shows right away.',
        },
        {
          type: 'steps',
          items: [
            'Click an **edge** or a **face** of the part. [[Shift]] + click adds more.',
            'Choose the command in the bar that appears below, with **right-click** or in the **Modify** group.',
            'Type the size. While the panel is open, each click on the part adds or removes edges or faces.',
            'Press **OK**. To change it later, **double-click** the feature in the tree.',
          ],
        },
        {
          type: 'table',
          head: ['Command', 'What it does'],
          rows: [
            [
              'Fillet',
              'Rounds the picked edges. Clicking a face takes its whole border. In an inside corner it adds material.',
            ],
            ['Chamfer', 'Bevels the edges at 45° by the given distance.'],
            [
              'Push face',
              'Moves the face and lengthens or shortens the part; drag the arrow or type the distance (negative: inward). On a hole wall it changes the diameter.',
            ],
            ['Shell', 'Hollows the part with even walls. The picked faces stay open.'],
            [
              'Hole here',
              'Places a perpendicular hole at the clicked point; on a round face, at its center.',
            ],
            ['Sketch', 'Opens a sketch on the picked face to extrude or cut from it.'],
            [
              'Rib',
              'Stiffening wall: draw a **loose line** from one side of the part to the other (Line, two clicks and [[Enter]]) and press **Rib**.',
            ],
          ],
        },
        { type: 'h', text: 'Extrude only part of the sketch' },
        {
          type: 'list',
          items: [
            'When shapes overlap or sit inside one another, the sketch is split into **areas**. While extruding, click the area you want; more clicks add or remove others.',
            'After accepting, **Extrude another area** uses the same drawing with another distance. Also with right-click → **Use its sketch again**. It is a copy: changing one sketch does not change the other.',
          ],
        },
        { type: 'h', text: 'Lean on the part while drawing' },
        {
          type: 'list',
          items: [
            'The part’s edges show as dashed lines. The cursor snaps to **endpoints, midpoints, centers and tangents**.',
            '**Project geometry** ([[P]]) copies into the sketch the edge or face outline you click.',
          ],
        },
        {
          type: 'note',
          text: 'If a size does not fit, the feature says so and the part does not change: try a smaller one. When two different fillets meet at a corner, pick all those edges in the same feature.',
        },
      ],
    },
    {
      id: 'menu-contextual',
      icon: 'menu',
      title: 'Right-click menu',
      lead: 'The commands you need at each moment, around the cursor.',
      blocks: [
        {
          type: 'figure',
          img: 'menu',
          alt: 'Marking menu open during an extrude with OK, Join, Flip direction, Cut, Cancel, Intersect and Symmetric.',
          caption: 'During an extrude, right-click offers OK, Cancel and the output and direction options.',
        },
        {
          type: 'p',
          text: 'A **right-click without dragging** (on a Mac also **Control + click**, or a two-finger tap) opens a marking menu with up to eight commands around the cursor and a list with the rest. You do not need to hit the button: move the mouse towards the command and click. Dragging with the right button still pans the view.',
        },
        {
          type: 'table',
          head: ['Where', 'What it offers'],
          rows: [
            [
              'On empty space',
              '2D sketch, Extrude, Revolve, Hole, Zoom to fit, Linear pattern, Undo and Home view; in the list, Redo, Circular pattern and Mirror.',
            ],
            [
              'On a face of the part',
              'Sketch on this face, Edit the feature, Edit sketch, Duplicate, Suppress and Delete.',
            ],
            ['On a sketch', 'Extrude and Revolve with that profile, plus edit, duplicate or delete.'],
            ['During an extrude', 'OK, Cancel, Join, Cut, Intersect, Flip direction and Symmetric.'],
            ['While picking the plane', 'XY, XZ, YZ and Cancel.'],
            [
              'In the sketch editor',
              'The drawing tools, Finish sketch and, in the list, Add/Subtract, Delete and Frame.',
            ],
            ['In the tree', 'The same options as on the feature in the 3D view.'],
          ],
        },
        {
          type: 'keys',
          rows: [
            ['[[←]] [[→]] [[↑]] [[↓]]', 'Move between commands'],
            ['[[Enter]]', 'Run the focused command'],
            ['[[Esc]]', 'Close the menu'],
          ],
        },
      ],
    },
    {
      id: 'mecanico',
      icon: 'mechanical',
      title: 'Holes, gears and patterns',
      lead: 'The mechanical tools, with standard dimensions.',
      blocks: [
        { type: 'h', text: 'Holes' },
        {
          type: 'list',
          items: [
            '**Size**: M2 to M12 with the standard clearance hole, or **Custom** with any diameter.',
            '**Through all** goes through the whole part; turn it off for a blind hole with its **Depth**.',
            '**Head recess**: none, **counterbore** (socket head screws, ISO 4762) or **countersink 90°** (flat head, ISO 10642).',
            '**Drill direction**: downward by default; choose another to drill side faces.',
            'The **Position** is the hole’s entry point, on the face of the part.',
          ],
        },
        { type: 'holeTable' },
        { type: 'h', text: 'Gears' },
        {
          type: 'figure',
          img: 'engranaje',
          alt: '24-tooth spur gear with its hub and shaft bore.',
          caption: 'Involute gear generated from the module and the number of teeth.',
        },
        {
          type: 'list',
          items: [
            '**Module** (m): the size of the tooth. Two gears only mesh if they share the same module.',
            '**Number of teeth** (z), **Thickness**, **Pressure angle** (usually 20°) and **Bore diameter**.',
            'The panel shows the pitch diameter (m · z) and the outside diameter (m · (z + 2)).',
          ],
        },
        {
          type: 'tip',
          title: 'To make two gears mesh',
          text: 'Space them m · (z₁ + z₂) / 2 apart. For example, module 2 with 20 and 40 teeth: 2 · (20 + 40) / 2 = 60 mm between centers. The **Gear train** template is built this way.',
        },
        { type: 'h', text: 'Patterns and mirror' },
        {
          type: 'list',
          items: [
            '**Feature to repeat**: any earlier feature in the tree. If it is selected when you create the pattern, it is picked automatically.',
            '**Linear pattern**: direction, count and spacing, plus an optional second direction for a grid.',
            '**Circular pattern**: axis, count, total angle (360° spreads the copies around a full turn) and center.',
            '**Mirror**: copies the feature across a plane: right (YZ), front (XZ) or top (XY), with an optional offset.',
            'Patterns use the same effect as the feature they repeat: a pattern of holes cuts.',
          ],
        },
      ],
    },
    {
      id: 'ensamblaje',
      icon: 'assembly',
      title: 'Assemblies and motion',
      lead: 'Put parts together, make them rotate or slide and check that they don’t collide.',
      blocks: [
        {
          type: 'figure',
          img: 'ensamblaje',
          alt: 'Gear train assembly with the pinion selected and its motion panel.',
          caption: 'Each component has a placement and, optionally, a motion.',
        },
        { type: 'h', text: 'Building the assembly' },
        {
          type: 'steps',
          items: [
            'Switch to **Assembly** mode. If there are no components yet, the active part is inserted.',
            'Press **Insert** and choose a part. You can insert the same part several times: each copy is a **component**.',
            'Select a component (in the list or in the view) and set its **Position** and **Rotation** in mm and degrees.',
            'If you change a part in Part mode, all of its components update.',
          ],
        },
        { type: 'h', text: 'Join faces' },
        {
          type: 'steps',
          items: [
            'Press **Join faces** (or right-click the view → **Join faces**).',
            'Choose **Face to face** (they touch) or **Flush** (same plane, facing the same way) and, optionally, an **Offset**.',
            'Click the face of the component **to move**, then the face of the other one. The first component turns and moves until they fit.',
          ],
        },
        {
          type: 'tip',
          text: '**Join faces** places the component once; it does not leave a permanent constraint. If you move the other part later, join them again.',
        },
        { type: 'h', text: 'Motion' },
        {
          type: 'list',
          items: [
            '**Fixed**, **Rotation** or **Slide**, with its **Axis**.',
            'Rotation: **Speed (rpm)**. Slide: **Speed (mm/s)** and **Travel** (back and forth).',
            '**Initial phase**: sets the starting position, for example so the teeth of two gears line up.',
            'Press **Play** to watch the mechanism work; **Restart** goes back to the start. **Simulation speed** speeds up or slows down the animation.',
          ],
        },
        {
          type: 'tip',
          text: 'In a gear pair, speeds are inverse to the tooth counts and in opposite directions: with 20 and 40 teeth, if the pinion turns at 30 rpm, the wheel turns at −15 rpm.',
        },
        { type: 'h', text: 'Analysis' },
        {
          type: 'list',
          items: [
            '**Exploded view**: pulls the components apart to show how the assembly goes together. It appears with nothing selected.',
            '**Check interference**: finds overlapping components and reports the clashing volume. Use it before manufacturing.',
            '**Bill of materials**: parts, quantities, material and mass. **Download CSV** opens it in a spreadsheet.',
            'The eye icon hides a component without removing it.',
          ],
        },
      ],
    },
    {
      id: 'planos',
      icon: 'drawing',
      title: 'Technical drawings',
      lead: 'Standard views with scale, dimensions and a title block, ready to print.',
      blocks: [
        {
          type: 'figure',
          img: 'plano',
          alt: 'A4 drawing with front, top, right and isometric views, overall dimensions and a title block.',
          caption: 'The drawing is generated from the model and updates when you change it.',
        },
        {
          type: 'steps',
          items: [
            'Switch to **Drawing** mode.',
            'In **What to draw** choose a part or the **Whole assembly**.',
            'Choose an **A4** or **A3** sheet. The automatic **Scale** picks the largest standard scale that fits; you can also set it.',
            'Choose the **Projection system**: **First angle** (European, ISO E) or **Third angle** (American).',
            'Fill in **Drawn by** and **Drawing no.**; they appear in the title block.',
            'Press **Download PDF** to print or **Download PNG** for an image.',
          ],
        },
        {
          type: 'list',
          items: [
            'It includes the **front**, **top**, **right** and **isometric** views.',
            '**Dimension the overall size** adds the total length, width and height.',
            'The title block shows the title, part, material, scale, mass, date and the projection symbol.',
          ],
        },
        {
          type: 'note',
          text: 'The drawing uses the 3D view to generate its views: it needs WebGL, like the rest of the app.',
        },
      ],
    },
    {
      id: 'render',
      icon: 'render',
      title: 'Realistic render',
      lead: 'Images with physical materials, reflections and shadows to present your design.',
      blocks: [
        {
          type: 'figure',
          img: 'render',
          alt: 'Render of the gear train with studio lighting and soft shadows.',
          caption: 'In Render mode materials reflect light like real ones.',
        },
        {
          type: 'steps',
          items: [
            'Switch to **Render** mode.',
            'At the top of the panel choose whether to show the active **Part** or the **Assembly**.',
            'Choose the **Lighting**: **Light studio**, **Dark studio** or **Technical neutral**.',
            'Adjust the **Exposure** if the image is too bright or dark; turn on **Contact shadows**.',
            'Orient the view and press **Capture high-resolution image**.',
          ],
        },
        {
          type: 'tip',
          text: '**Auto-rotate (turntable)** spins the model slowly: great for showing it on screen. Metal, plastic and wood look different because each material has its own shine and roughness.',
        },
      ],
    },
    {
      id: 'imprimir',
      icon: 'print',
      title: 'Preparing for 3D printing',
      lead: 'Material, bed size, quality and the right file format.',
      blocks: [
        {
          type: 'figure',
          img: 'impresion',
          alt: 'Part panel with the 3D printing section, the chosen bed and the mesh quality.',
          caption: 'The part panel computes mass and filament and checks the print bed.',
          narrow: 320,
        },
        {
          type: 'steps',
          items: [
            'With nothing selected (press [[Esc]]), the panel shows the **Part properties**.',
            'Choose the **Material**: PLA, PETG, ABS, nylon or resin for printing; metals and wood help estimate the mass of a machined part.',
            'Under **3D printing** choose your **Print bed**: you will see whether the part fits or should be rotated or split.',
            'Check the 1.75 mm filament estimate. It assumes a solid part; with partial infill you will use less.',
            'Export with **Export → 3MF**.',
          ],
        },
        {
          type: 'table',
          head: ['Format', 'When to use it'],
          rows: [
            [
              '3MF (recommended)',
              'Keeps units, colors and each object’s position. PrusaSlicer, Bambu Studio, Cura and OrcaSlicer open it.',
            ],
            ['STL', 'The universal format: every slicer accepts it, but it only stores the shape.'],
            ['OBJ', 'To take the model into other 3D software.'],
          ],
        },
        {
          type: 'list',
          items: [
            '**Mesh quality**: **Draft** keeps editing smooth on complex parts; **High** smooths curves on screen. Export always uses high quality.',
            'Dimensions are in millimeters, the unit slicers expect.',
            'For parts that fit together, leave a few tenths of a millimeter of clearance; the exact value depends on your printer.',
          ],
        },
      ],
    },
    {
      id: 'guardar',
      icon: 'save',
      title: 'Save, open and export',
      lead: 'Your model history and every output format.',
      blocks: [
        { type: 'h', text: 'Your history' },
        {
          type: 'list',
          items: [
            '**Save to my history** (or [[Ctrl]] + [[S]]) saves the whole model to your account, with every feature still editable. After that the button becomes **Save**, and you can also **Save a copy**.',
            '**My 3D models** lists what you saved so you can open it again.',
            '**New** starts another model with the template window.',
            'The left side of the bar tells you whether there are unsaved changes.',
          ],
        },
        { type: 'h', text: 'Export menu' },
        {
          type: 'figure',
          img: 'exportar',
          alt: 'Export menu open with 3MF, STL, OBJ, PNG image, JSON project and Open project.',
          caption: 'In Assembly mode the whole assembly is exported; in the other modes, the active part.',
          narrow: 520,
        },
        {
          type: 'list',
          items: [
            '**3MF**, **STL** and **OBJ**: the geometry for printing or for other software.',
            '**PNG image of the view**: a snapshot of what you see.',
            '**Editable project (.json)**: the model with its whole tree, to back it up or share it.',
            '**Open .json project…**: loads a project exported earlier.',
          ],
        },
        {
          type: 'tip',
          text: 'Undo and redo keep up to 120 steps: [[Ctrl]] + [[Z]] and [[Ctrl]] + [[Y]].',
        },
      ],
    },
    {
      id: 'atajos',
      icon: 'keys',
      title: 'Keyboard shortcuts',
      lead: 'Work faster without letting go of the mouse.',
      blocks: [
        { type: 'h', text: 'General' },
        {
          type: 'keys',
          rows: [
            ['[[F1]]', 'Open this guide'],
            ['[[Ctrl]] + [[Z]]', 'Undo'],
            ['[[Ctrl]] + [[Y]]', 'Redo'],
            ['[[Ctrl]] + [[S]]', 'Save to your history'],
            ['[[Delete]]', 'Delete the selected feature or component'],
            ['[[Esc]]', 'Clear the selection'],
          ],
        },
        { type: 'h', text: 'Modeling (as in Inventor)' },
        {
          type: 'keys',
          rows: [
            ['[[S]]', '2D sketch'],
            ['[[E]]', 'Extrude'],
            ['[[R]]', 'Revolve'],
            ['[[H]]', 'Hole'],
            ['[[Enter]] / [[Esc]]', 'Accept / cancel the extrude or revolve in progress'],
            ['Right-click', 'Menu with the commands for the moment'],
          ],
        },
        { type: 'h', text: '3D view' },
        {
          type: 'keys',
          rows: [
            ['[[F]]', 'Zoom to fit'],
            ['[[1]] … [[7]]', 'Front, Top, Right, Back, Bottom, Left, Isometric'],
            ['[[M]]', 'Measure distance'],
          ],
        },
        { type: 'h', text: 'Sketch' },
        {
          type: 'keys',
          rows: [
            ['[[L]] · [[R]] · [[C]] · [[D]]', 'Line, Rectangle, Circle, Dimension'],
            ['Typing a number', 'Goes to the dynamic input while drawing'],
            ['[[Tab]]', 'Switch field (width/height, length/angle)'],
            ['[[Enter]]', 'Confirm the value or close the line'],
            ['[[Delete]]', 'Delete the selected shape or dimension'],
            ['[[Esc]]', 'Cancel drawing (to leave, **Finish sketch**)'],
          ],
        },
        { type: 'h', text: 'Dimension fields' },
        {
          type: 'keys',
          rows: [
            ['[[↑]] / [[↓]]', 'One step up or down'],
            ['[[Shift]] / [[Alt]] while dragging', 'Step ×10 / ×0.1'],
            ['[[Enter]] / [[Esc]]', 'Confirm / restore'],
          ],
        },
        {
          type: 'note',
          text: 'View shortcuts don’t fire while you type in a field, so you can enter numbers without surprises.',
        },
      ],
    },
    {
      id: 'problemas',
      icon: 'help',
      title: 'Frequently asked questions',
      lead: 'Quick fixes for the most common situations.',
      blocks: [
        {
          type: 'table',
          head: ['Situation', 'What to do'],
          rows: [
            [
              '“Could not be computed with these values”',
              'Some dimension is impossible (for example, a shell thicker than the part). Check the latest values or undo with [[Ctrl]] + [[Z]].',
            ],
            [
              '“Does not change the body”',
              'The feature doesn’t touch the part: check its position. For a hole, the position must be on a face and the direction must point into the material.',
            ],
            [
              '“Choose an earlier feature to repeat”',
              'The pattern or mirror has nothing to copy: choose the **Feature to repeat**.',
            ],
            [
              'I can’t see the model',
              'Press [[F]] to frame it. Check that the feature isn’t suppressed (crossed-out eye) and that the component isn’t hidden.',
            ],
            [
              'Editing feels slow',
              'Set **Mesh quality** to **Draft** while you design; export still uses high quality.',
            ],
            [
              'The hole doesn’t go through',
              'Turn on **Through all** or increase the **Depth**, and check the **Drill direction**.',
            ],
            [
              '“WebGL is off”',
              'Turn on hardware acceleration in your browser or try another one. Meanwhile you can still edit the tree and export.',
            ],
            [
              'I lost a change',
              'Undo keeps the last 120 steps. Save to your history often with [[Ctrl]] + [[S]].',
            ],
          ],
        },
        {
          type: 'tip',
          text: 'Want complete examples? Open the templates with **New** and explore how each model is built.',
        },
      ],
    },
  ],
};
