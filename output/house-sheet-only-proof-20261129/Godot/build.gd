extends SceneTree

func _initialize() -> void:
	call_deferred("build")

func same(a: Color,b: Color) -> bool:
	return (a.a == 0.0 and b.a == 0.0) or a == b

func make_tiles(file: String) -> TileSet:
	var texture := load(file) as Texture2D
	var image := texture.get_image()
	var result := TileSet.new()
	result.tile_size = Vector2i(8,8)
	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = Vector2i(8,8)
	atlas.margins = Vector2i.ZERO
	atlas.separation = Vector2i.ZERO
	for y in range(image.get_height()/8):
		for x in range(image.get_width()/8):
			var nonempty := false
			for py in range(8):
				for px in range(8): nonempty = nonempty or image.get_pixel(x*8+px,y*8+py).a > 0
			if nonempty: atlas.create_tile(Vector2i(x,y))
	assert(result.add_source(atlas,0) == 0)
	return result

func build() -> void:
	var layout: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://proof-layout.json"))
	var house_tiles := make_tiles("res://HouseStructure.png")
	var wall_tiles := make_tiles("res://WallTiles.png")
	var house := house_tiles.get_source(0) as TileSetAtlasSource
	assert(house.texture.resource_path == "res://HouseStructure.png")
	assert(house_tiles.get_source_count() == 1 and house.get_tiles_count() == 108)
	assert(ResourceSaver.save(house_tiles,"res://HouseStructure.tres") == OK)
	assert(ResourceSaver.save(wall_tiles,"res://WallFromProject.tres") == OK)
	var root := Node2D.new()
	root.name = "SheetOnlyProof"
	root.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var wood_layer := TileMapLayer.new()
	wood_layer.name = "Wood_ONLY_HouseStructure_PNG"
	wood_layer.tile_set = house_tiles
	var wall_layer := TileMapLayer.new()
	wall_layer.name = "Wall_ExistingMaterial"
	wall_layer.tile_set = wall_tiles
	root.add_child(wall_layer);wall_layer.owner = root
	root.add_child(wood_layer);wood_layer.owner = root
	for c: Dictionary in layout["woodCells"]:
		wood_layer.set_cell(Vector2i(c["x"],c["y"]),0,Vector2i(c["atlasX"],c["atlasY"]))
	for c: Dictionary in layout["wallCells"]:
		var n := int(c["tile"])
		wall_layer.set_cell(Vector2i(c["x"],c["y"]),0,Vector2i(n%10,floori(n/10.0)))
	assert(wood_layer.get_used_cells().size() == 147)
	assert(wall_layer.get_used_cells().size() == 72)
	var wood_pixels := Image.create(180,180,false,Image.FORMAT_RGBA8)
	wood_pixels.fill(Color.TRANSPARENT)
	for cell in wood_layer.get_used_cells():
		assert(wood_layer.get_cell_source_id(cell) == 0)
		wood_pixels.blend_rect(house.texture.get_image(),Rect2i(wood_layer.get_cell_atlas_coords(cell)*8,Vector2i(8,8)),cell*8)
	var user := (load("res://UserWood.png") as Texture2D).get_image()
	for y in range(180):
		for x in range(180): assert(same(wood_pixels.get_pixel(x,y),user.get_pixel(x,y)))
	assert(wood_pixels.save_png("res://Godot_ActualWood_HousePNGOnly.png") == OK)
	var combined := Image.create(180,180,false,Image.FORMAT_RGBA8)
	combined.fill(Color.TRANSPARENT)
	for layer: TileMapLayer in [wall_layer,wood_layer]:
		var source := layer.tile_set.get_source(0) as TileSetAtlasSource
		for cell in layer.get_used_cells(): combined.blend_rect(source.texture.get_image(),Rect2i(layer.get_cell_atlas_coords(cell)*8,Vector2i(8,8)),cell*8)
	var expected := (load("res://HouseOnly_RoomProof.png") as Texture2D).get_image()
	for y in range(180):
		for x in range(180): assert(same(combined.get_pixel(x,y),expected.get_pixel(x,y)))
	assert(combined.save_png("res://Godot_ActualRoom.png") == OK)
	var camera := Camera2D.new()
	camera.position = Vector2(90,90);camera.zoom = Vector2(3,3)
	root.add_child(camera);camera.owner = root
	var scene := PackedScene.new()
	assert(scene.pack(root) == OK)
	assert(ResourceSaver.save(scene,"res://HouseOnlyRoom.tscn") == OK)
	var config := ConfigFile.new()
	config.set_value("application","config/name","House PNG Only Proof")
	config.set_value("application","run/main_scene","res://HouseOnlyRoom.tscn")
	config.set_value("display","window/size/viewport_width",540)
	config.set_value("display","window/size/viewport_height",540)
	config.set_value("rendering","renderer/rendering_method","gl_compatibility")
	config.set_value("rendering","textures/canvas_textures/default_texture_filter",0)
	config.set_value("rendering","environment/defaults/default_clear_color",Color("2f3b3d"))
	assert(config.save("res://project.godot") == OK)
	print("PASS: wood 147/147 cells use ONLY HouseStructure.png (one source, no flips/offsets); visible pixels equal user drawing; walls separate; 0 missing pieces.")
	root.free();quit(0)
