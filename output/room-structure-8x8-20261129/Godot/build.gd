extends SceneTree

func _initialize() -> void:
	call_deferred("build")

func add_segment(c: Dictionary, a: Vector2i, b: Vector2i) -> void:
	while a != b:
		var step := Vector2i(signi(b.x-a.x), 0) if a.x != b.x else Vector2i(0, signi(b.y-a.y))
		var forward := 2 if step.x > 0 else 8 if step.x < 0 else 4 if step.y > 0 else 1
		var reverse := 8 if step.x > 0 else 2 if step.x < 0 else 1 if step.y > 0 else 4
		c[a] = c.get(a, 0) | forward
		a += step
		c[a] = c.get(a, 0) | reverse

func put_thin(layer: TileMapLayer, at: Vector2i, mask: int) -> void:
	layer.set_cell(at, 0, Vector2i(mask % 4, 8 + floori(mask / 4.0)))

func build() -> void:
	var texture := load("res://Structure_8x8.png") as Texture2D
	assert(texture != null)
	var image := texture.get_image()
	assert(image.get_size() == Vector2i(80,96))
	var tiles := TileSet.new()
	tiles.tile_size = Vector2i(8,8)
	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = Vector2i(8,8)
	atlas.margins = Vector2i.ZERO
	atlas.separation = Vector2i.ZERO
	var count := 0
	for y in range(12):
		for x in range(10):
			var present := false
			for py in range(8):
				for px in range(8):
					present = present or image.get_pixel(x*8+px,y*8+py).a > 0
			if present:
				atlas.create_tile(Vector2i(x,y))
				count += 1
	assert(count == 116)
	assert(tiles.add_source(atlas,0) == 0)
	assert(ResourceSaver.save(tiles,"res://Structure_8x8.tres",ResourceSaver.FLAG_RELATIVE_PATHS) == OK)
	var root := Node2D.new()
	root.name = "RoomStructureDemo"
	root.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var floor_shape := Polygon2D.new()
	floor_shape.name = "DemoFloorOnly"
	floor_shape.polygon = PackedVector2Array([Vector2(24,24),Vector2(88,24),Vector2(88,56),Vector2(200,56),Vector2(200,168),Vector2(136,168),Vector2(136,216),Vector2(88,216),Vector2(88,168),Vector2(24,168)])
	floor_shape.color = Color("c19a7a")
	root.add_child(floor_shape)
	floor_shape.owner = root
	for rectangle in [Rect2(29,28,50,24),Rect2(91,60,102,24)]:
		var wall := Polygon2D.new()
		wall.polygon = PackedVector2Array([rectangle.position,rectangle.position+Vector2(rectangle.size.x,0),rectangle.end,rectangle.position+Vector2(0,rectangle.size.y)])
		wall.color = Color("decdaa")
		root.add_child(wall)
		wall.owner = root
	var structure := TileMapLayer.new()
	structure.name = "WoodStructure_8px"
	structure.tile_set = tiles
	root.add_child(structure)
	structure.owner = root
	var paths := [[1,1,5,1],[5,1,5,3],[5,3,12,3],[12,3,12,10],[12,10,8,10],[8,10,8,13],[8,13,5,13],[5,13,5,10],[5,10,1,10],[1,10,1,1]]
	var connections := {}
	for path in paths:
		add_segment(connections,Vector2i(path[0],path[1]),Vector2i(path[2],path[3]))
	for cell: Vector2i in connections:
		var mask: int = connections[cell]
		var anchor := Vector2i(mask % 4 * 2, floori(mask / 4.0) * 2)
		for y in range(2):
			for x in range(2):
				var delta := Vector2i(x,y)
				if atlas.has_tile(anchor+delta):
					structure.set_cell(cell*2+delta,0,anchor+delta)
	var skirting := TileMapLayer.new()
	skirting.name = "Skirting_8px"
	skirting.tile_set = tiles
	root.add_child(skirting)
	skirting.owner = root
	for i in range(6): put_thin(skirting,Vector2i(4+i,6),10)
	for i in range(12): put_thin(skirting,Vector2i(12+i,10),10)
	put_thin(skirting,Vector2i(11,10),6)
	put_thin(skirting,Vector2i(11,11),5)
	put_thin(skirting,Vector2i(11,12),3)
	put_thin(skirting,Vector2i(12,12),10)
	var camera := Camera2D.new()
	camera.name = "Camera"
	camera.position = Vector2(112,120)
	camera.zoom = Vector2(2,2)
	root.add_child(camera)
	camera.owner = root
	var packed := PackedScene.new()
	assert(packed.pack(root) == OK)
	assert(ResourceSaver.save(packed,"res://RoomStructureDemo.tscn",ResourceSaver.FLAG_RELATIVE_PATHS) == OK)
	var cfg := ConfigFile.new()
	cfg.set_value("application","config/name","8px Room Structure")
	cfg.set_value("application","run/main_scene","res://RoomStructureDemo.tscn")
	cfg.set_value("display","window/size/viewport_width",448)
	cfg.set_value("display","window/size/viewport_height",480)
	cfg.set_value("rendering","renderer/rendering_method","gl_compatibility")
	cfg.set_value("rendering","textures/canvas_textures/default_texture_filter",0)
	cfg.set_value("rendering","environment/defaults/default_clear_color",Color("2f3b3d"))
	assert(cfg.save("res://project.godot") == OK)
	var reread := ResourceLoader.load("res://Structure_8x8.tres","TileSet",ResourceLoader.CACHE_MODE_IGNORE) as TileSet
	assert(reread.tile_size == Vector2i(8,8))
	assert((reread.get_source(0) as TileSetAtlasSource).get_tiles_count() == 116)
	assert(structure.get_used_cells().size() > 0 and skirting.get_used_cells().size() == 22)
	print("PASS: Godot 4.7.2, TileSet 8x8, 116 atlas cells, structure + skirting TileMapLayers; resource saved/reloaded; scene packed.")
	root.free()
	quit(0)
