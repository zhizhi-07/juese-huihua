extends SceneTree

func _initialize() -> void:
	call_deferred("build")

func same_pixel(a: Color, b: Color) -> bool:
	return (a.a == 0.0 and b.a == 0.0) or a == b

func make_tiles(file: String) -> TileSet:
	var texture := load(file) as Texture2D
	var image := texture.get_image()
	var tiles := TileSet.new()
	tiles.tile_size = Vector2i(8,8)
	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = Vector2i(8,8)
	atlas.margins = Vector2i.ZERO
	atlas.separation = Vector2i.ZERO
	for y in range(image.get_height()/8):
		for x in range(image.get_width()/8):
			var present := false
			for py in range(8):
				for px in range(8):
					present = present or image.get_pixel(x*8+px,y*8+py).a > 0
			if present: atlas.create_tile(Vector2i(x,y))
	assert(tiles.add_source(atlas,0) == 0)
	return tiles

func build() -> void:
	var layout: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://frame-layout.json"))
	var tiles := make_tiles("res://ReferenceFrame_Tiles.png")
	var atlas := tiles.get_source(0) as TileSetAtlasSource
	assert(atlas.get_tiles_count() == 61)
	assert(ResourceSaver.save(tiles,"res://ReferenceRoom_8x8.tres") == OK)
	var skirting_tiles := make_tiles("res://Skirting_Corrected.png")
	assert(ResourceSaver.save(skirting_tiles,"res://Skirting_7px_8x8.tres") == OK)
	var skirting := (skirting_tiles.get_source(0) as TileSetAtlasSource).texture.get_image()
	var seam_tests := 0
	for a in range(16):
		for b in range(16):
			var aa := Vector2i(a%4*16, floori(a/4.0)*16)
			var bb := Vector2i(b%4*16, floori(b/4.0)*16)
			if (a&2) and (b&8):
				for i in range(16): assert(same_pixel(skirting.get_pixelv(aa+Vector2i(15,i)),skirting.get_pixelv(bb+Vector2i(0,i))))
				seam_tests += 1
			if (a&4) and (b&1):
				for i in range(16): assert(same_pixel(skirting.get_pixelv(aa+Vector2i(i,15)),skirting.get_pixelv(bb+Vector2i(i,0))))
				seam_tests += 1
	var straight_origin := Vector2i(32,32)
	var height := 0
	for y in range(16):
		if skirting.get_pixelv(straight_origin+Vector2i(0,y)).a > 0: height += 1
	assert(height == 7)
	for y in range(5): assert(skirting.get_pixel(48+6,y).a == 1.0)
	var root := Node2D.new()
	root.name = "ReferenceRoom_1to1"
	root.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var layers: Array[TileMapLayer] = []
	for field in ["wallCells","cells"]:
		var layer := TileMapLayer.new()
		layer.name = "ExistingWallMaterial" if field == "wallCells" else "ReferenceWoodFrame"
		layer.tile_set = tiles
		root.add_child(layer)
		layer.owner = root
		for c: Dictionary in layout[field]:
			var number := int(c["tile"])
			layer.set_cell(Vector2i(int(c["x"]),int(c["y"])),0,Vector2i(number%10,floori(number/10.0)))
		assert(layer.map_to_local(Vector2i.ZERO) == Vector2(4,4))
		layers.append(layer)
	assert(layers[0].get_used_cells().size() == 72 and layers[1].get_used_cells().size() == 147)
	var actual := Image.create(180,180,false,Image.FORMAT_RGBA8)
	actual.fill(Color.TRANSPARENT)
	var source := atlas.texture.get_image()
	for layer in layers:
		for cell in layer.get_used_cells():
			var ac := layer.get_cell_atlas_coords(cell)
			actual.blend_rect(source,Rect2i(ac*8,Vector2i(8,8)),cell*8)
	var expected := Image.load_from_file("res://ReferenceRoomWithWall.png")
	expected.convert(Image.FORMAT_RGBA8)
	assert(actual.save_png("res://Godot_ActualCells_Reconstructed.png") == OK)
	if actual.get_data() != expected.get_data():
		var differences := 0
		for y in range(180):
			for x in range(180):
				if not same_pixel(actual.get_pixel(x,y),expected.get_pixel(x,y)):
					if differences < 4: print("DIFF ",x,",",y," ",actual.get_pixel(x,y)," vs ",expected.get_pixel(x,y))
					differences += 1
		print("Different visible pixels: ",differences)
		assert(differences == 0)
	var camera := Camera2D.new()
	camera.position = Vector2(90,90)
	camera.zoom = Vector2(3,3)
	root.add_child(camera)
	camera.owner = root
	var scene := PackedScene.new()
	assert(scene.pack(root) == OK)
	assert(ResourceSaver.save(scene,"res://ReferenceRoom.tscn") == OK)
	var config := ConfigFile.new()
	config.set_value("application","config/name","Reference Room 1 to 1")
	config.set_value("application","run/main_scene","res://ReferenceRoom.tscn")
	config.set_value("display","window/size/viewport_width",540)
	config.set_value("display","window/size/viewport_height",540)
	config.set_value("rendering","renderer/rendering_method","gl_compatibility")
	config.set_value("rendering","textures/canvas_textures/default_texture_filter",0)
	config.set_value("rendering","environment/defaults/default_clear_color",Color("2f3b3d"))
	assert(config.save("res://project.godot") == OK)
	print("PASS: 219 actual TileMapLayer cells reconstruct native 180x180 PNG exactly; 61 tile images; skirting is 7px high, upward return present, ",seam_tests," joint-edge tests passed.")
	root.free()
	quit(0)
