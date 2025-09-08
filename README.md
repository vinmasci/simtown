# Road System - Plot Subdivision Tool

A modular, Cities Skylines-inspired road drawing and plot subdivision system built with vanilla JavaScript and HTML5 Canvas. Designed as a prototype for eventual implementation in Unreal Engine.

## 🎮 Features

- **Straight Roads**: Click two points to create straight road segments
- **Curved Roads**: Three-click system (start → forward → sideways) for bezier curves
- **Smart Snapping**: 
  - Cyan highlights for endpoint connections
  - Gold highlights for intersection creation
- **Edit Mode**: Drag nodes to adjust curves, right-click to add nodes
- **Plot Subdivision**: Draw 4-sided plots that auto-subdivide based on frontage
- **Professional Intersections**: Clean junction squares with no center lines

## 🏗️ Architecture

```
PlotSubdivider/
├── index.html                 # Main entry point
├── css/
│   └── styles.css            # All styling
└── js/
    ├── main.js               # Application coordinator
    ├── core/                 # Data structures
    │   ├── road.js          # Road class with bezier curves
    │   ├── plot.js          # Plot subdivision logic
    │   ├── intersections.js # Unified intersection system
    │   └── AppState.js      # State management
    ├── modes/               # Drawing modes
    │   ├── roadMode.js     # Straight road drawing
    │   ├── curveMode.js    # Curved road drawing
    │   ├── editMode.js     # Node editing
    │   └── plotMode.js     # Plot drawing
    ├── ui/                  # Rendering
    │   └── renderer.js     # Canvas rendering engine
    └── utils/              # Utilities
        ├── constants.js    # Shared constants
        ├── math.js        # Math functions
        └── snapping.js    # Snap utilities
```

## 🚀 Getting Started

1. Start a local server:
```bash
python3 -m http.server 8888
```

2. Open in browser:
```
http://localhost:8888
```

## 🎨 Key Design Patterns

### Modular Architecture
- Each mode is a separate class with consistent interface
- Shared utilities prevent code duplication
- Clear separation between data (core) and presentation (ui)

### Intersection System
```javascript
// Two-tier snapping priority:
1. Endpoints (cyan) - Connect roads end-to-end
2. Intersections (gold) - Split roads at crossing points
```

### Bezier Curves
- Quadratic bezier curves for smooth roads
- Control nodes for curve adjustment
- Real-time preview with ghost roads

## 🔧 Core Classes

### Road
- Manages points and control nodes
- Generates bezier curve points
- Calculates road length

### Plot  
- 4-point polygon system
- Auto-subdivision based on frontage
- Area calculations

### Renderer
- Canvas drawing abstraction
- Layered rendering (grid → roads → intersections → UI)
- Efficient redraw management

## 🎮 Controls

### Keyboard
- **Shift**: Constrain to straight lines or perfect circles
- **Esc**: Cancel current operation
- **Right-click**: Add node (Edit mode)

### Drawing Modes
1. **Straight Road**: 2-click placement with auto-chaining
2. **Curved Road**: 3-click Cities Skylines style
3. **Edit**: Drag nodes and control points
4. **Plot**: 3 clicks + drag for 4th point

## 🏁 Porting to Unreal Engine

### Algorithm Mapping
```javascript
// JavaScript
Road.updateCurve() → Unreal Spline Component
Plot.subdivide() → Procedural Mesh Generation
Intersection detection → Line trace / collision detection
```

### Data Structure Translation
- `Road` class → `ARoad` Actor with Spline Component
- `Plot` class → `APlot` Actor with Procedural Mesh
- Canvas rendering → Widget Blueprint or HUD

## 📊 Performance Considerations

- Efficient intersection detection using segment-based checks
- Minimal redraw using layered rendering
- Bezier curves generated only when control nodes move
- Set-based duplicate detection for intersections

## 🔄 Future Enhancements

- [ ] Undo/redo system
- [ ] Road width customization
- [ ] Traffic flow visualization
- [ ] Zoning system
- [ ] Save/load functionality
- [ ] Grid snapping option
- [ ] Road types (highway, street, path)

## 📝 Development Notes

The system prioritizes:
1. **Clean code structure** for easy porting
2. **Visual feedback** for user actions
3. **Realistic intersections** like city planning software
4. **Smooth curves** using proper bezier math

All algorithms are engine-agnostic and can be directly translated to C++ or Blueprints.