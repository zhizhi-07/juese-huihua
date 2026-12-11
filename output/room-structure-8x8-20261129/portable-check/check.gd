extends SceneTree
func _initialize() -> void:
 var ts := load("res://Pack/Structure_8x8.tres") as TileSet
 assert(ts.tile_size == Vector2i(8,8))
 var atlas := ts.get_source(0) as TileSetAtlasSource
 assert(atlas.texture.resource_path == "res://Pack/Structure_8x8.png")
 assert(atlas.texture_region_size == Vector2i(8,8))
 var scene := load("res://Pack/RoomStructureDemo.tscn") as PackedScene
 var node := scene.instantiate()
 assert(node.get_node("Skirting_8px") is TileMapLayer)
 node.free()
 print("PASS portable pack: relative PNG and TileSet resolve inside res://Pack, 8px tiles; demo instantiated.")
 quit(0)
